import path from 'path';
import fs from 'fs';
import { logger } from '../utils/logger.js';
import { getActivePage } from './browser.js';

export async function clickElement(selectorOrText, page = null) {
    const targetPage = page || await getActivePage();
    logger.info(`Attempting to click: "${selectorOrText}"`);

    try {
        // 1. Try finding by accessible role/text if simple string
        const textLocator = targetPage.getByText(selectorOrText, { exact: false }).first();
        if (await textLocator.isVisible({ timeout: 2000 }).catch(() => false)) {
            await textLocator.click();
            logger.success(`Clicked element by text: "${selectorOrText}"`);
            await targetPage.waitForTimeout(1000);
            return { success: true };
        }

        // 2. Try by button role
        const roleButton = targetPage.getByRole('button', { name: selectorOrText }).first();
        if (await roleButton.isVisible({ timeout: 1000 }).catch(() => false)) {
            await roleButton.click();
            logger.success(`Clicked button role: "${selectorOrText}"`);
            await targetPage.waitForTimeout(1000);
            return { success: true };
        }

        // 3. Try standard CSS selector
        const cssLocator = targetPage.locator(selectorOrText).first();
        await cssLocator.click({ timeout: 5000 });
        logger.success(`Clicked element by selector: "${selectorOrText}"`);
        await targetPage.waitForTimeout(1000);
        return { success: true };
    } catch (err) {
        logger.error(`Click failed for "${selectorOrText}": ${err.message}`);
        return { success: false, error: err.message };
    }
}

export async function fillInput(selectorOrLabel, value, page = null) {
    const targetPage = page || await getActivePage();
    logger.info(`Attempting to fill input: "${selectorOrLabel}"`);

    try {
        // Try by accessible label first
        const labelLocator = targetPage.getByLabel(selectorOrLabel).first();
        if (await labelLocator.isVisible({ timeout: 2000 }).catch(() => false)) {
            await labelLocator.fill(value);
            logger.success(`Filled input by label: "${selectorOrLabel}"`);
            return { success: true };
        }

        // Try placeholder
        const placeholderLocator = targetPage.getByPlaceholder(selectorOrLabel).first();
        if (await placeholderLocator.isVisible({ timeout: 1500 }).catch(() => false)) {
            await placeholderLocator.fill(value);
            logger.success(`Filled input by placeholder: "${selectorOrLabel}"`);
            return { success: true };
        }

        // Try standard selector
        const cssLocator = targetPage.locator(selectorOrLabel).first();
        await cssLocator.fill(value, { timeout: 5000 });
        logger.success(`Filled input by selector: "${selectorOrLabel}"`);
        return { success: true };
    } catch (err) {
        logger.error(`Fill input failed for "${selectorOrLabel}": ${err.message}`);
        return { success: false, error: err.message };
    }
}

export async function takeScreenshot(customName = null, page = null) {
    const targetPage = page || await getActivePage();
    const screenshotsDir = path.resolve('./logs/screenshots');

    try {
        if (!fs.existsSync(screenshotsDir)) {
            fs.mkdirSync(screenshotsDir, { recursive: true });
        }
        const timestamp = Date.now();
        const filename = customName ? `${customName}-${timestamp}.png` : `screenshot-${timestamp}.png`;
        const filePath = path.join(screenshotsDir, filename);

        await targetPage.screenshot({ path: filePath, fullPage: false });
        logger.success(`Screenshot saved to: ${filePath}`);
        return { success: true, filePath };
    } catch (err) {
        logger.error(`Screenshot failed: ${err.message}`);
        return { success: false, error: err.message };
    }
}

export async function waitForElement(selector, timeoutMs = 10000, page = null) {
    const targetPage = page || await getActivePage();
    try {
        await targetPage.waitForSelector(selector, { timeout: timeoutMs, state: 'visible' });
        return { success: true };
    } catch (err) {
        return { success: false, error: err.message };
    }
}
