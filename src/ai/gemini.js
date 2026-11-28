import { GoogleGenAI } from '@google/genai';
import { config, validateConfig } from '../utils/config.js';
import { logger } from '../utils/logger.js';
import {
    SYSTEM_PROMPT,
    PLANNER_PROMPT_TEMPLATE,
    SUMMARIZE_LESSON_PROMPT,
    EXPLAIN_QUESTION_PROMPT
} from './prompts.js';

let genAIInstance = null;

function getClient() {
    if (!genAIInstance) {
        const { isValid, issues } = validateConfig();
        if (!isValid) {
            throw new Error(`Gemini API cannot initialize: ${issues.join(' ')}`);
        }
        genAIInstance = new GoogleGenAI({
            apiKey: config.geminiApiKey
        });
    }
    return genAIInstance;
}

const CANDIDATE_MODELS = [
    config.geminiModel || 'gemini-3.7-flash',
    'gemini-3.7-flash',
    'gemini-3.5-flash',
    'gemini-3.8-flash',
    'gemini-3.1-flash-lite'
];

/**
 * Robust content generation with automatic model fallback for 503 (high demand) and 429
 */
export async function askGemini(prompt, systemInstruction = SYSTEM_PROMPT) {
    const ai = getClient();
    // Unique candidates in priority order
    const models = Array.from(new Set(CANDIDATE_MODELS));
    let lastError = null;

    for (const model of models) {
        for (let attempt = 1; attempt <= 2; attempt++) {
            try {
                const response = await ai.models.generateContent({
                    model,
                    contents: prompt,
                    config: {
                        systemInstruction
                    }
                });

                return response.text || '';
            } catch (err) {
                lastError = err;
                const isRetryable = err.status === 503 ||
                                    err.status === 429 ||
                                    err.message?.includes('503') ||
                                    err.message?.includes('429') ||
                                    err.message?.includes('high demand') ||
                                    err.message?.includes('RESOURCE_EXHAUSTED') ||
                                    err.message?.includes('UNAVAILABLE');

                if (isRetryable) {
                    logger.warn(`Model ${model} unavailable (attempt ${attempt}/2): ${err.message?.slice(0, 100)}`);
                    if (attempt < 2) {
                        await new Promise(r => setTimeout(r, 1500));
                    }
                } else {
                    // Non-retryable error on this model (e.g. 404), switch to next model immediately
                    break;
                }
            }
        }
        logger.info(`Switching to backup model from ${model}...`);
    }

    logger.error('All Gemini candidate models failed.');
    throw lastError || new Error('Failed to reach Gemini API across all candidate models.');
}

/**
 * Plans the next action given user instruction, page observations, and tools schema.
 */
export async function planNextStep(instruction, pageState, toolsList, history = []) {
    const prompt = PLANNER_PROMPT_TEMPLATE(instruction, pageState, toolsList, history);

    try {
        const responseText = await askGemini(prompt);
        // Extract JSON from response (handling potential markdown code blocks)
        const jsonMatch = responseText.match(/```json\s*([\s\S]*?)\s*```/) || responseText.match(/\{[\s\S]*\}/);
        const rawJson = jsonMatch ? (jsonMatch[1] || jsonMatch[0]) : responseText;
        const parsed = JSON.parse(rawJson);

        return {
            thought: parsed.thought || 'Planning step...',
            tool: parsed.tool || 'finish',
            args: parsed.args || {},
            finalResponse: parsed.finalResponse || ''
        };
    } catch (err) {
        logger.error(`Error parsing planner response: ${err.message}`);
        return {
            thought: 'Failed to parse planner output, ending execution gracefully.',
            tool: 'finish',
            args: {},
            finalResponse: `I encountered an issue planning the next action: ${err.message}`
        };
    }
}

/**
 * Summarizes lesson content
 */
export async function summarizeContent(lessonText, context = {}) {
    const prompt = SUMMARIZE_LESSON_PROMPT(lessonText, context);
    return await askGemini(prompt);
}

/**
 * Explains a networking question and its choices
 */
export async function explainQuestion(questionPrompt, choices = []) {
    const prompt = EXPLAIN_QUESTION_PROMPT(questionPrompt, choices);
    return await askGemini(prompt);
}
