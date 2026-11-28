import path from 'path';
import fs from 'fs';
import { chromium } from 'playwright';
import { config } from '../utils/config.js';
import { logger } from '../utils/logger.js';

let contextInstance = null;
let activePage = null;

export async function launchBrowser(options = {}) {
    if (contextInstance && activePage && !activePage.isClosed()) {
        return { context: contextInstance, page: activePage };
    }

    const isHeadless = options.headless !== undefined ? options.headless : config.headless;
    const userDataDir = options.userDataDir || path.resolve(config.browserDataDir);

    try {
        if (!fs.existsSync(userDataDir)) {
            fs.mkdirSync(userDataDir, { recursive: true });
        }
    } catch {
        // Ignore directory create error
    }

    logger.info(`Launching Chromium with persistent session (headless: ${isHeadless})...`);

    // Launch with persistent context to retain Google and NetAcad logins
    contextInstance = await chromium.launchPersistentContext(userDataDir, {
        headless: isHeadless,
        viewport: { width: 1280, height: 800 },
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
        args: [
            '--disable-blink-features=AutomationControlled',
            '--no-sandbox'
        ]
    });

    const pages = contextInstance.pages();
    activePage = pages.length > 0 ? pages[0] : await contextInstance.newPage();

    // Default navigation timeout
    activePage.setDefaultTimeout(30000);

    logger.success('Browser session ready.');
    return { context: contextInstance, page: activePage };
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
        logger.info('Browser session closed.');
    } catch (err) {
        logger.warn(`Error during browser shutdown: ${err.message}`);
    } finally {
        contextInstance = null;
        activePage = null;
    }
}
