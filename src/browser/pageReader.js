import { logger } from '../utils/logger.js';
import { getActivePage } from './browser.js';

export async function getPageTitle(page = null) {
    const targetPage = page || await getActivePage();
    return await targetPage.title();
}

export async function extractHeadings(page = null) {
    const targetPage = page || await getActivePage();
    return await targetPage.evaluate(() => {
        const headings = [];
        const elements = document.querySelectorAll('h1, h2, h3, h4');
        elements.forEach(el => {
            const text = (el.innerText || el.textContent || '').trim();
            if (text) {
                headings.push({ tag: el.tagName.toLowerCase(), text });
            }
        });
        return headings;
    });
}

export async function getPageContent(page = null, maxLength = 6000) {
    const targetPage = page || await getActivePage();
    try {
        const content = await targetPage.evaluate(() => {
            // Remove scripts, styles, svgs, and iframes from clone
            const clone = document.body.cloneNode(true);
            const toRemove = clone.querySelectorAll('script, style, noscript, svg, nav, footer, header');
            toRemove.forEach(el => el.remove());
            
            // Extract text of main content or body
            const main = clone.querySelector('main, article, [role="main"], #content, .content');
            const source = main || clone;
            return source.innerText || source.textContent || '';
        });

        const cleaned = content.replace(/\s+/g, ' ').trim();
        if (cleaned.length > maxLength) {
            return cleaned.substring(0, maxLength) + '... [Content truncated for analysis]';
        }
        return cleaned;
    } catch (err) {
        logger.error(`Failed to extract page content: ${err.message}`);
        return '';
    }
}

export async function extractLinks(page = null) {
    const targetPage = page || await getActivePage();
    return await targetPage.evaluate(() => {
        const links = [];
        const elements = document.querySelectorAll('a[href]');
        elements.forEach(el => {
            const text = (el.innerText || el.textContent || '').trim();
            const href = el.getAttribute('href');
            if (text && href && !href.startsWith('javascript:') && !href.startsWith('#')) {
                links.push({ text, href });
            }
        });
        return links.slice(0, 50); // Limit to first 50 relevant links
    });
}

export async function extractQuestionsAndChoices(page = null) {
    const targetPage = page || await getActivePage();
    return await targetPage.evaluate(() => {
        const questions = [];
        // Look for quiz / question containers commonly used in NetAcad / LMS platforms
        const questionElements = document.querySelectorAll(
            '[class*="question"], [id*="question"], fieldset, [role="group"], .quiz-item'
        );

        questionElements.forEach((container, idx) => {
            const promptEl = container.querySelector('[class*="prompt"], [class*="title"], legend, p, h3, h4');
            const prompt = promptEl ? promptEl.innerText.trim() : '';

            const choices = [];
            const choiceEls = container.querySelectorAll('label, [class*="choice"], [class*="option"], li');
            choiceEls.forEach(c => {
                const choiceText = c.innerText.trim();
                if (choiceText && !choices.includes(choiceText)) {
                    choices.push(choiceText);
                }
            });

            if (prompt || choices.length > 0) {
                questions.push({
                    index: idx + 1,
                    prompt: prompt || 'Unlabeled question prompt',
                    choices: choices.slice(0, 10)
                });
            }
        });

        return questions;
    });
}
