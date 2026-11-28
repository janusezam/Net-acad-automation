import {
    navigateToUrl,
    openNetAcad,
    getCurrentUrl
} from '../browser/navigation.js';
import {
    getPageTitle,
    extractHeadings,
    getPageContent,
    extractLinks,
    extractQuestionsAndChoices
} from '../browser/pageReader.js';
import {
    clickElement,
    fillInput,
    takeScreenshot,
    waitForElement
} from '../browser/actions.js';
import { logger } from '../utils/logger.js';

export const TOOLS_DEFINITIONS = [
    {
        name: 'navigate_to_url',
        description: 'Navigate to a specific web address URL',
        parameters: {
            url: { type: 'string', required: true, description: 'The destination URL' }
        }
    },
    {
        name: 'open_netacad',
        description: 'Navigate directly to the Cisco NetAcad home page',
        parameters: {}
    },
    {
        name: 'get_page_content',
        description: 'Extract visible text content from the current web page',
        parameters: {
            maxLength: { type: 'number', required: false, description: 'Maximum character length of content' }
        }
    },
    {
        name: 'get_page_title',
        description: 'Get the title of the current page',
        parameters: {}
    },
    {
        name: 'extract_headings',
        description: 'Extract headings (h1, h2, h3, h4) from the current page',
        parameters: {}
    },
    {
        name: 'extract_links',
        description: 'Extract useful navigation links from the current page',
        parameters: {}
    },
    {
        name: 'extract_questions',
        description: 'Extract quiz or practice questions and their options from the page',
        parameters: {}
    },
    {
        name: 'click_element',
        description: 'Click on a button, link, or element specified by text or CSS selector',
        parameters: {
            selectorOrText: { type: 'string', required: true, description: 'The text on the element or CSS selector' }
        }
    },
    {
        name: 'fill_input',
        description: 'Fill in an input field identified by label or CSS selector',
        parameters: {
            selectorOrLabel: { type: 'string', required: true, description: 'The field label or CSS selector' },
            value: { type: 'string', required: true, description: 'The value to enter' }
        }
    },
    {
        name: 'take_screenshot',
        description: 'Capture a screenshot of the current page for visual inspection',
        parameters: {
            name: { type: 'string', required: false, description: 'Optional name identifier for the screenshot' }
        }
    },
    {
        name: 'wait_for_element',
        description: 'Wait for a specific element to appear on the page',
        parameters: {
            selector: { type: 'string', required: true, description: 'CSS selector of the element' },
            timeoutMs: { type: 'number', required: false, description: 'Max wait time in milliseconds' }
        }
    }
];

export async function executeTool(toolName, args = {}) {
    logger.info(`Executing tool: \x1b[35m${toolName}\x1b[0m with args: ${JSON.stringify(args)}`);

    switch (toolName) {
        case 'navigate_to_url': {
            if (!args.url || typeof args.url !== 'string') {
                return { error: 'Missing or invalid "url" argument.' };
            }
            return await navigateToUrl(args.url);
        }

        case 'open_netacad': {
            return await openNetAcad();
        }

        case 'get_page_content': {
            const length = typeof args.maxLength === 'number' ? args.maxLength : 5000;
            const content = await getPageContent(null, length);
            return { length: content.length, snippet: content.substring(0, 300) + '...', fullText: content };
        }

        case 'get_page_title': {
            const title = await getPageTitle();
            return { title };
        }

        case 'extract_headings': {
            const headings = await extractHeadings();
            return { count: headings.length, headings };
        }

        case 'extract_links': {
            const links = await extractLinks();
            return { count: links.length, sample: links.slice(0, 15) };
        }

        case 'extract_questions': {
            const questions = await extractQuestionsAndChoices();
            return { count: questions.length, questions };
        }

        case 'click_element': {
            if (!args.selectorOrText) {
                return { error: 'Missing "selectorOrText" argument.' };
            }
            // Ethical guardrail: Prevent auto-submitting graded assessments
            const lower = args.selectorOrText.toLowerCase();
            if (lower.includes('submit quiz') || lower.includes('finish attempt') || lower.includes('submit exam')) {
                return {
                    error: 'BLOCKED: Submission of graded assessments requires explicit human confirmation. Tool execution halted.'
                };
            }
            return await clickElement(args.selectorOrText);
        }

        case 'fill_input': {
            if (!args.selectorOrLabel || args.value === undefined) {
                return { error: 'Missing "selectorOrLabel" or "value" argument.' };
            }
            return await fillInput(args.selectorOrLabel, String(args.value));
        }

        case 'take_screenshot': {
            return await takeScreenshot(args.name);
        }

        case 'wait_for_element': {
            if (!args.selector) {
                return { error: 'Missing "selector" argument.' };
            }
            return await waitForElement(args.selector, args.timeoutMs || 10000);
        }

        default:
            return { error: `Unknown tool: ${toolName}. Must be one of: ${TOOLS_DEFINITIONS.map(t => t.name).join(', ')}` };
    }
}
