import readline from 'readline';
import { runAgentLoop } from './src/agent/agent.js';
import { closeBrowser } from './src/browser/browser.js';
import { takeScreenshot } from './src/browser/actions.js';
import { loadProgress } from './src/utils/tracker.js';
import { validateConfig, config } from './src/utils/config.js';
import { logger } from './src/utils/logger.js';

function printBanner() {
    console.log('\n\x1b[36m====================================================\x1b[0m');
    console.log('\x1b[1m\x1b[32m           NETACAD AI AGENT (Autonomous CLI)        \x1b[0m');
    console.log('\x1b[36m====================================================\x1b[0m');
    
    const { isValid, issues } = validateConfig();
    if (!isValid) {
        console.log(`\x1b[33mStatus: \x1b[31mDegraded (Config issues: ${issues.join(', ')})\x1b[0m`);
    } else {
        console.log(`\x1b[33mStatus: \x1b[32mConnected\x1b[0m | Model: \x1b[35m${config.geminiModel}\x1b[0m | Headless: \x1b[35m${config.headless}\x1b[0m`);
    }

    console.log('\nExample Commands / Instructions:');
    console.log('  \x1b[90m>\x1b[0m \x1b[37mOpen NetAcad\x1b[0m');
    console.log('  \x1b[90m>\x1b[0m \x1b[37mSummarize my current lesson\x1b[0m');
    console.log('  \x1b[90m>\x1b[0m \x1b[37mExplain this networking question\x1b[0m');
    console.log('  \x1b[90m>\x1b[0m \x1b[37mprogress\x1b[0m           (Show learning tracker data)');
    console.log('  \x1b[90m>\x1b[0m \x1b[37mscreenshot\x1b[0m         (Capture current browser screen)');
    console.log('  \x1b[90m>\x1b[0m \x1b[37mexit\x1b[0m               (Close browser and exit)\n');
}

function displayProgress() {
    const data = loadProgress();
    console.log('\n\x1b[34m--- LEARNING PROGRESS --- \x1b[0m');
    console.log(`Last Updated: ${data.lastUpdated || 'Never'}`);
    console.log(`Current Course: ${data.currentCourse || 'None'}`);
    console.log(`Current Lesson: ${data.currentLesson || 'None'}`);
    
    const visits = data.history || [];
    console.log(`Total Pages Visited: ${visits.length}`);
    if (visits.length > 0) {
        console.log('Recent Visits:');
        visits.slice(-3).forEach((v, i) => {
            console.log(`  ${i + 1}. [${v.timestamp.slice(0, 16)}] ${v.title || v.url}`);
        });
    }

    const summaries = Object.keys(data.summaries || {});
    console.log(`Saved Summaries: ${summaries.length}`);
    summaries.slice(-3).forEach(s => {
        console.log(`  - ${s}`);
    });
    console.log('-------------------------\n');
}

async function startCli() {
    printBanner();

    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
    });

    const promptUser = () => {
        rl.question('\x1b[1m\x1b[32mnetacad-agent>\x1b[0m ', async (input) => {
            const command = input.trim();

            if (!command) {
                promptUser();
                return;
            }

            const lower = command.toLowerCase();

            if (lower === 'exit' || lower === 'quit') {
                console.log('Exiting NetAcad AI Agent. Closing browser session...');
                await closeBrowser();
                rl.close();
                process.exit(0);
            }

            if (lower === 'progress' || lower === 'show progress') {
                displayProgress();
                promptUser();
                return;
            }

            if (lower === 'screenshot' || lower === 'take screenshot') {
                const res = await takeScreenshot('manual');
                if (res.success) {
                    console.log(`\x1b[32mScreenshot captured:\x1b[0m ${res.filePath}`);
                } else {
                    console.log(`\x1b[31mFailed to take screenshot:\x1b[0m ${res.error}`);
                }
                promptUser();
                return;
            }

            if (lower === 'help') {
                printBanner();
                promptUser();
                return;
            }

            try {
                console.log('\n\x1b[90m[Processing instruction with AI agent...]\x1b[0m');
                const outcome = await runAgentLoop(command);
                
                console.log('\n\x1b[32m================ AGENT RESPONSE ================\x1b[0m');
                console.log(outcome.response);
                console.log('\x1b[32m================================================\x1b[0m\n');
            } catch (err) {
                logger.error(`Error during instruction execution: ${err.message}`);
            }

            promptUser();
        });
    };

    promptUser();

    process.on('SIGINT', async () => {
        console.log('\nReceived interrupt signal. Closing browser...');
        await closeBrowser();
        process.exit(0);
    });
}

startCli().catch(err => {
    logger.error(`Fatal application error: ${err.message}`);
    process.exit(1);
});
