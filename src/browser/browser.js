import { chromium } from 'playwright';
import { config } from '../utils/config.js';
import { logger } from '../utils/logger.js';

let browserInstance = null;
let contextInstance = null;
let activePage = null;

export async function launchBrowser(options = {}) {
    if (browserInstance && activePage && !activePage.isClosed()) {
        return { browser: browserInstance, context: contextInstance, page: activePage };
    }

    const isHeadless = options.headless !== undefined ? options.headless : config.headless;
    logger.info(`Launching Chromium (headless: ${isHeadless})...`);

    browserInstance = await chromium.launch({
        headless: isHeadless,
        args: ['--disable-blink-features=AutomationControlled', '--no-sandbox']
    });

    contextInstance = await browserInstance.newContext({
        viewport: { width: 1280, height: 800 },
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'
    });

    activePage = await contextInstance.newPage();

    // Default navigation timeout
    activePage.setDefaultTimeout(30000);

    logger.success('Browser launched successfully.');
    return { browser: browserInstance, context: contextInstance, page: activePage };
}

export async function getActivePage() {
    if (!activePage || activePage.isClosed()) {
        const { page } = await launchBrowser();
        return page;
    }
    return activePage;
}

export async function closeBrowser() {
    try {
        if (activePage && !activePage.isClosed()) {
            await activePage.close().catch(() => {});
        }
        if (contextInstance) {
            await contextInstance.close().catch(() => {});
        }
        if (browserInstance) {
            await browserInstance.close().catch(() => {});
        }
        logger.info('Browser closed.');
    } catch (err) {
        logger.warn(`Error during browser shutdown: ${err.message}`);
    } finally {
        browserInstance = null;
        contextInstance = null;
        activePage = null;
    }
}
