import { config } from '../utils/config.js';
import { logger } from '../utils/logger.js';
import { getActivePage } from './browser.js';

export async function navigateToUrl(url, page = null) {
    const targetPage = page || await getActivePage();
    logger.info(`Navigating to: ${url}`);
    try {
        await targetPage.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
        // Give dynamic pages a moment to settle
        await targetPage.waitForTimeout(1500);
        const title = await targetPage.title();
        logger.success(`Navigated to: ${title} (${targetPage.url()})`);
        return { success: true, url: targetPage.url(), title };
    } catch (err) {
        logger.error(`Navigation failed for ${url}: ${err.message}`);
        return { success: false, error: err.message, url: targetPage.url() };
    }
}

export async function openNetAcad(page = null) {
    return await navigateToUrl(config.netacadUrl, page);
}

export async function getCurrentUrl(page = null) {
    const targetPage = page || await getActivePage();
    return targetPage.url();
}
