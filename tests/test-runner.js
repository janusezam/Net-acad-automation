import { validateConfig, config } from '../src/utils/config.js';
import { logger } from '../src/utils/logger.js';
import { askGemini } from '../src/ai/gemini.js';
import { launchBrowser, closeBrowser, getActivePage } from '../src/browser/browser.js';
import { navigateToUrl, getCurrentUrl } from '../src/browser/navigation.js';
import { getPageTitle, getPageContent, extractHeadings } from '../src/browser/pageReader.js';
import { executeTool } from '../src/agent/tools.js';
import { loadProgress, recordVisit } from '../src/utils/tracker.js';
import { isGradedOrAssignment, handleEmbeddedVideos } from '../src/agent/autoStudy.js';

let passed = 0;
let failed = 0;

function assert(condition, message) {
    if (condition) {
        logger.success(`[PASS] ${message}`);
        passed++;
    } else {
        logger.error(`[FAIL] ${message}`);
        failed++;
    }
}

async function runTests() {
    console.log('\n\x1b[36m========================================\x1b[0m');
    console.log('\x1b[1m   Running NetAcad AI Agent Test Suite  \x1b[0m');
    console.log('\x1b[36m========================================\x1b[0m\n');

    // Test 1: Configuration & Secrets
    try {
        const conf = validateConfig();
        assert(typeof conf.isValid === 'boolean', 'Configuration validation returns boolean isValid');
        assert(config.geminiModel.length > 0, `Configured model is "${config.geminiModel}"`);
        const redacted = logger.redact(config.geminiApiKey);
        assert(!redacted.includes(config.geminiApiKey) || config.geminiApiKey.length === 0, 'Logger properly masks sensitive API key');
    } catch (err) {
        assert(false, `Config test threw error: ${err.message}`);
    }

    // Test 2: Progress Tracker
    try {
        recordVisit('https://example.com/test', 'Test Page', 'Test Course', 'Lesson 1');
        const progress = loadProgress();
        assert(Array.isArray(progress.history), 'Progress tracker saves history array');
        assert(progress.history.some(h => h.url === 'https://example.com/test'), 'Progress tracker records URL visit');
    } catch (err) {
        assert(false, `Progress tracker threw error: ${err.message}`);
    }

    // Test 3: Tool Registry and Guardrails
    try {
        const blockedResult = await executeTool('click_element', { selectorOrText: 'Submit Quiz' });
        assert(blockedResult.error && blockedResult.error.startsWith('BLOCKED:'), 'Safety guardrail prevents auto-submitting graded quizzes');
    } catch (err) {
        assert(false, `Tool safety test threw error: ${err.message}`);
    }

    // Test 4: Playwright Browser Launch & Content Extraction
    try {
        // Run test browser headless
        await launchBrowser({ headless: true });
        const nav = await navigateToUrl('https://example.com');
        assert(nav.success === true, 'Successfully navigated to test page (example.com)');

        const page = await getActivePage();
        const title = await getPageTitle(page);
        assert(title.toLowerCase().includes('example'), `Extracted page title correctly: "${title}"`);

        const content = await getPageContent(page);
        assert(content.length > 10, `Extracted readable text content (${content.length} chars)`);

        // Test heading extraction with deterministic HTML
        await page.setContent('<h1>Welcome to NetAcad</h1><h2>Module 1: Networking Basics</h2>');
        const headings = await extractHeadings(page);
        assert(headings.length === 2 && headings[0].text === 'Welcome to NetAcad', `Extracted ${headings.length} headings successfully`);

        await closeBrowser();
        assert(true, 'Browser closed cleanly');
    } catch (err) {
        await closeBrowser().catch(() => {});
        assert(false, `Browser automation test threw error: ${err.message}`);
    }

    // Test 5: Gemini API Connectivity
    try {
        if (!config.geminiApiKey) {
            logger.warn('Skipping Gemini API test (GEMINI_API_KEY not set)');
        } else {
            const reply = await askGemini('Respond with only the single word: "VERIFIED"');
            assert(reply && reply.toUpperCase().includes('VERIFIED'), `Gemini API returned valid response: "${reply.trim()}"`);
        }
    } catch (err) {
        assert(false, `Gemini API test failed: ${err.message}`);
    }

    // Test 6: Auto-Study Graded Assessment Guardrail Detection
    try {
        const examCheck = isGradedOrAssignment('Checkpoint Exam: Network Security Exam', '', '');
        assert(examCheck.isGraded === true, 'Auto-Study correctly flags "Checkpoint Exam" as graded');

        const packetTracerCheck = isGradedOrAssignment('Packet Tracer - Configure IPv4 and IPv6 ACLs', '', '');
        assert(packetTracerCheck.isGraded === true, 'Auto-Study correctly flags "Packet Tracer" assignment as graded');

        const normalLessonCheck = isGradedOrAssignment('15.3.1 The Importance of Explainable AI', 'https://netacad.com/launch', 'Lesson text');
        assert(normalLessonCheck.isGraded === false, 'Auto-Study correctly classifies regular reading topic as non-graded');

        assert(typeof handleEmbeddedVideos === 'function', 'Auto-Study provides embedded video skipping handler');
    } catch (err) {
        assert(false, `Auto-study detection test threw error: ${err.message}`);
    }

    console.log('\n\x1b[36m========================================\x1b[0m');
    console.log(`Tests Finished: \x1b[32m${passed} Passed\x1b[0m, \x1b[31m${failed} Failed\x1b[0m`);
    console.log('\x1b[36m========================================\x1b[0m\n');

    if (failed > 0) {
        process.exit(1);
    }
}

runTests().catch(err => {
    logger.error(`Test runner error: ${err.message}`);
    process.exit(1);
});
