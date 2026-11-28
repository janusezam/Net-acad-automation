import { launchBrowser, getActivePage } from '../browser/browser.js';
import { getCurrentUrl } from '../browser/navigation.js';
import { getPageTitle, extractHeadings, getPageContent } from '../browser/pageReader.js';
import { planAction } from './planner.js';
import { executeTool } from './tools.js';
import { config } from '../utils/config.js';
import { logger } from '../utils/logger.js';
import { recordVisit, recordSummary } from '../utils/tracker.js';
import { summarizeContent, explainQuestion } from '../ai/gemini.js';

export async function runAgentLoop(userInstruction) {
    logger.info(`Starting NetAcad AI Agent with instruction: "${userInstruction}"`);

    // Ensure browser is ready
    await launchBrowser();
    const page = await getActivePage();

    const history = [];
    let stepCount = 0;
    const maxSteps = config.maxAgentSteps;

    // Helper: Fast-path for explicit user questions / summaries
    const lowerInstruction = userInstruction.toLowerCase();

    // Fast-path: Direct URL navigation (e.g., pasting course links)
    const urlMatch = userInstruction.match(/https?:\/\/[^\s]+/);
    if (urlMatch && (lowerInstruction.startsWith('go to') || lowerInstruction.startsWith('open') || lowerInstruction.startsWith('navigate') || userInstruction.trim() === urlMatch[0])) {
        logger.info(`Fast-path: Navigating directly to ${urlMatch[0]}`);
        await executeTool('navigate_to_url', { url: urlMatch[0] });
        const pageTitle = await getPageTitle(page).catch(() => '');
        return {
            success: true,
            stepsExecuted: 1,
            response: `Successfully navigated to: "${pageTitle || 'Page'}" (${urlMatch[0]}).`
        };
    }

    // Fast-path: If user simply asked to open NetAcad and we are not there yet
    if (lowerInstruction === 'open netacad' || lowerInstruction === 'open netacad.') {
        const current = await getCurrentUrl(page).catch(() => '');
        if (!current || current === 'about:blank' || !current.includes('netacad')) {
            logger.info('Fast-path: Opening NetAcad directly...');
            await executeTool('open_netacad');
            const pageTitle = await getPageTitle(page).catch(() => '');
            return {
                success: true,
                stepsExecuted: 1,
                response: `Successfully navigated to Cisco Networking Academy (${pageTitle || 'NetAcad'}). You can now log in or give your next instruction.`
            };
        }
    }

    while (stepCount < maxSteps) {
        stepCount++;
        logger.info(`--- Step ${stepCount}/${maxSteps} ---`);

        // 1. Observe current page state
        const currentUrl = await getCurrentUrl(page).catch(() => '');
        const title = await getPageTitle(page).catch(() => '');
        const headings = await extractHeadings(page).catch(() => []);
        const rawContent = await getPageContent(page, 2000).catch(() => '');

        // Record progress if page has opened
        if (currentUrl && currentUrl !== 'about:blank') {
            recordVisit(currentUrl, title);
        }

        const pageState = {
            url: currentUrl,
            title,
            headings: headings.slice(0, 10),
            contentSnippet: rawContent.substring(0, 500)
        };

        // 2. Ask Gemini to plan next step
        const plan = await planAction(userInstruction, pageState, history);
        logger.info(`Gemini Thought: \x1b[33m${plan.thought}\x1b[0m`);

        // Check if finished
        if (plan.tool === 'finish' || !plan.tool) {
            let finalResponse = plan.finalResponse;

            // If user asked to summarize and we have page content, generate summary
            if (lowerInstruction.includes('summarize') && rawContent && (!finalResponse || finalResponse.length < 50)) {
                logger.info('Generating structured lesson summary...');
                finalResponse = await summarizeContent(rawContent, { title });
                recordSummary(title || 'Current Lesson', finalResponse);
            }

            // If user asked to explain a question and we have questions or content
            if ((lowerInstruction.includes('explain') || lowerInstruction.includes('question')) && (!finalResponse || finalResponse.length < 50)) {
                logger.info('Generating networking concept explanation...');
                finalResponse = await explainQuestion(rawContent.substring(0, 1000));
            }

            logger.success('Agent completed task.');
            return {
                success: true,
                stepsExecuted: stepCount,
                response: finalResponse || 'Task finished successfully.'
            };
        }

        // 3. Execute tool
        const toolResult = await executeTool(plan.tool, plan.args);

        // 4. Save to history
        history.push({
            tool: plan.tool,
            args: plan.args,
            result: toolResult
        });

        // 5. If tool execution was blocked by safety guardrails, end gracefully
        if (toolResult && toolResult.error && toolResult.error.startsWith('BLOCKED:')) {
            logger.warn(toolResult.error);
            return {
                success: false,
                stepsExecuted: stepCount,
                response: toolResult.error
            };
        }
    }

    logger.warn(`Reached maximum agent steps (${maxSteps}).`);
    return {
        success: false,
        stepsExecuted: stepCount,
        response: 'Reached step limit before completing the full instruction. Current page content observed.'
    };
}
