import { chromium } from 'playwright';

async function main() {
    console.log('Starting NetAcad AI Agent...');

    const browser = await chromium.launch({
        headless: false
    });

    const page = await browser.newPage();

    await page.goto('https://www.netacad.com/');

    console.log('Browser launched successfully!');
    console.log('Page title:', await page.title());

    // Keep browser open for now
}

main().catch(console.error);