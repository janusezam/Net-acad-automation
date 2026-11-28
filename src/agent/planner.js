import { TOOLS_DEFINITIONS } from './tools.js';
import { planNextStep as geminiPlanner } from '../ai/gemini.js';

export async function planAction(userInstruction, pageState, history = []) {
    return await geminiPlanner(userInstruction, pageState, TOOLS_DEFINITIONS, history);
}
