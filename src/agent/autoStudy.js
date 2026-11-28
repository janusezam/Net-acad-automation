import { logger } from '../utils/logger.js';
import { getPageTitle, getPageContent, extractQuestionsAndChoices } from '../browser/pageReader.js';
import { askGemini, summarizeContent } from '../ai/gemini.js';
import { recordVisit, recordSummary } from '../utils/tracker.js';

/**
 * Checks if current page or item represents a graded exam, assignment, or checkpoint
 */
export function isGradedOrAssignment(title = '', url = '', content = '') {
    const combined = `${title} ${url} ${content}`.toLowerCase();
    const gradedPatterns = [
        'checkpoint exam',
        'graded exam',
        'final exam',
        'module exam',
        'assessment',
        'packet tracer -',
        'packet tracer assignment',
        'lab assignment',
        'submit quiz',
        'submit exam',
        'finish attempt'
    ];

    for (const pattern of gradedPatterns) {
        if (combined.includes(pattern)) {
            return {
                isGraded: true,
                reason: `Matched pattern: "${pattern}"`
            };
        }
    }

    return { isGraded: false, reason: null };
}

/**
 * Scans NetAcad left-hand course outline for incomplete modules (< 100%)
 */
export async function scanIncompleteModules(page) {
    try {
        const modules = await page.evaluate(() => {
            const results = [];
            // NetAcad curriculum list items commonly have text like "Module 3: ... 84%"
            const items = document.querySelectorAll('li, [role="treeitem"], [class*="module"], [class*="outline"]');
            
            items.forEach(el => {
                const text = (el.innerText || el.textContent || '').trim();
                const matchPercent = text.match(/(\d{1,3})%/);
                const isModule = /module\s+\d+/i.test(text);
                const isCheckpoint = /checkpoint/i.test(text);

                if (matchPercent && (isModule || isCheckpoint)) {
                    const percent = parseInt(matchPercent[1], 10);
                    if (percent < 100) {
                        results.push({
                            title: text.split('\n')[0].trim(),
                            percent,
                            isCheckpoint
                        });
                    }
                }
            });

            return results;
        });

        return modules;
    } catch (err) {
        logger.warn(`Could not scan outline modules: ${err.message}`);
        return [];
    }
}

/**
 * Automatically solves inline un-graded practice questions ("Check Your Understanding")
 */
export async function solveInlinePractice(page) {
    try {
        const questions = await extractQuestionsAndChoices(page);
        if (questions.length === 0) {
            return { solvedCount: 0, details: [] };
        }

        logger.info(`Found ${questions.length} inline practice question(s) on current page.`);
        const details = [];

        for (const q of questions) {
            if (!q.choices || q.choices.length === 0) continue;

            const prompt = `
Question: "${q.prompt}"
Choices:
${q.choices.map((c, i) => `${i + 1}. ${c}`).join('\n')}

Identify the single best correct choice. Return ONLY a JSON object:
{"choiceIndex": <1-based number>, "choiceText": "<exact text>", "reasoning": "<short explanation>"}
`;
            try {
                const response = await askGemini(prompt);
                const match = response.match(/\{[\s\S]*\}/);
                if (match) {
                    const parsed = JSON.parse(match[0]);
                    const targetChoice = parsed.choiceText || q.choices[parsed.choiceIndex - 1];

                    if (targetChoice) {
                        // Click the target radio / checkbox choice
                        const choiceLocator = page.getByText(targetChoice, { exact: false }).first();
                        if (await choiceLocator.isVisible({ timeout: 1500 }).catch(() => false)) {
                            await choiceLocator.click();
                            logger.success(`Answered practice question: "${targetChoice}"`);
                        }
                    }

                    details.push({
                        prompt: q.prompt,
                        selected: targetChoice,
                        reasoning: parsed.reasoning
                    });
                }
            } catch (err) {
                logger.warn(`Could not solve practice question ${q.index}: ${err.message}`);
            }
        }

        // Try clicking "Check" or "Verify" button for inline practice widgets if present
        const checkBtn = page.getByRole('button', { name: /check|verify|submit/i }).first();
        if (await checkBtn.isVisible({ timeout: 1000 }).catch(() => false)) {
            const btnText = await checkBtn.innerText().catch(() => '');
            if (!/exam|quiz/i.test(btnText)) {
                await checkBtn.click().catch(() => {});
                logger.info('Clicked inline practice "Check" button.');
            }
        }

        return { solvedCount: details.length, details };
    } catch (err) {
        logger.warn(`Error during practice solving: ${err.message}`);
        return { solvedCount: 0, details: [] };
    }
}

/**
 * Detects HTML5 videos or embedded players on the page, plays and fast-forwards them
 * to the end so NetAcad tracks the video topic as completed/watched.
 */
export async function handleEmbeddedVideos(page) {
    try {
        const videoResult = await page.evaluate(async () => {
            const videos = Array.from(document.querySelectorAll('video'));
            if (videos.length === 0) {
                return { found: false, count: 0 };
            }

            for (const v of videos) {
                try {
                    v.muted = true;
                    await v.play().catch(() => {});
                    if (v.duration && !isNaN(v.duration) && v.duration > 0) {
                        // Fast forward right to the end to trigger completion events
                        v.currentTime = Math.max(0, v.duration - 0.2);
                        v.dispatchEvent(new Event('timeupdate'));
                        v.dispatchEvent(new Event('ended'));
                    }
                } catch {
                    // Ignore DOM playback errors
                }
            }

            return { found: true, count: videos.length };
        });

        if (videoResult.found) {
            logger.info(`Detected and fast-forwarded ${videoResult.count} embedded video(s) to completion.`);
        }
        return videoResult;
    } catch (err) {
        logger.warn(`Could not process embedded videos: ${err.message}`);
        return { found: false, count: 0 };
    }
}

/**
 * Clicks the right navigation arrow to advance to the next NetAcad lesson
 */
export async function advanceToNextTopic(page) {
    logger.info('Advancing to next topic...');
    try {
        // Look for NetAcad right chevron or next arrow button
        const nextSelectors = [
            'button[aria-label*="next" i]',
            'button[title*="next" i]',
            '[class*="next-page"]',
            '[class*="next-topic"]',
            'a[aria-label*="next" i]',
            'button:has(svg[data-icon="chevron-right"])',
            '.next-button'
        ];

        for (const selector of nextSelectors) {
            const locator = page.locator(selector).first();
            if (await locator.isVisible({ timeout: 1500 }).catch(() => false)) {
                await locator.click();
                await page.waitForTimeout(2000);
                return true;
            }
        }

        // Alternative: Click right chevron character if present
        const chevronBtn = page.getByText('>', { exact: true }).first();
        if (await chevronBtn.isVisible({ timeout: 1000 }).catch(() => false)) {
            await chevronBtn.click();
            await page.waitForTimeout(2000);
            return true;
        }

        return false;
    } catch (err) {
        logger.warn(`Could not advance to next topic: ${err.message}`);
        return false;
    }
}

/**
 * Main Auto-Study loop that reads topics, auto-answers practice checks,
 * and halts for explicit permission on graded assignments or checkpoint exams.
 */
export async function startAutoStudy(page, callbacks = {}, maxTopics = 10) {
    logger.info(`Starting Auto-Study session (max topics: ${maxTopics})...`);
    let completedTopics = 0;
    const sessionLog = [];

    for (let i = 1; i <= maxTopics; i++) {
        logger.info(`=== Auto-Studying Topic ${i}/${maxTopics} ===`);
        await page.waitForTimeout(1500);

        const currentUrl = page.url();
        const title = await getPageTitle(page).catch(() => 'Untitled Lesson');
        const content = await getPageContent(page, 3000).catch(() => '');

        // 1. Guardrail Check: Is this a graded checkpoint exam, quiz, or assignment?
        const gradedCheck = isGradedOrAssignment(title, currentUrl, content);
        if (gradedCheck.isGraded) {
            logger.warn(`[GUARDRAIL TRIGGERED] Detected graded/checkpoint activity: "${title}" (${gradedCheck.reason})`);

            // Request permission from human user
            let proceed = false;
            if (callbacks.requestPermission) {
                proceed = await callbacks.requestPermission({
                    title,
                    url: currentUrl,
                    reason: gradedCheck.reason,
                    type: 'GRADED_ASSESSMENT'
                });
            }

            if (!proceed) {
                logger.info(`User declined or skipped graded activity: "${title}". Skipping to avoid submitting.`);
                sessionLog.push({ topic: title, status: 'SKIPPED_GRADED_CHECKPOINT' });
                
                // Try to advance past it or stop
                const advanced = await advanceToNextTopic(page);
                if (!advanced) {
                    logger.info('Cannot advance past graded checkpoint. Ending auto-study session.');
                    break;
                }
                continue;
            } else {
                logger.info(`User explicitly approved handling graded activity: "${title}".`);
            }
        }

        // 2. Reading Lesson & Summarization
        logger.info(`Reading and summarizing lesson: "${title}"`);
        const summary = await summarizeContent(content, { title });
        recordVisit(currentUrl, title);
        recordSummary(title, summary);

        // 3. Skip/Fast-forward embedded videos from start to finish
        await handleEmbeddedVideos(page);

        // 4. Solve Inline Practice / Check Your Understanding
        const practiceResult = await solveInlinePractice(page);
        if (practiceResult.solvedCount > 0) {
            logger.success(`Auto-solved ${practiceResult.solvedCount} inline practice question(s).`);
        }

        completedTopics++;
        sessionLog.push({
            topic: title,
            summarySnippet: summary.slice(0, 150) + '...',
            practiceSolved: practiceResult.solvedCount
        });

        if (callbacks.onTopicCompleted) {
            callbacks.onTopicCompleted({
                index: i,
                title,
                summary,
                practiceSolved: practiceResult.solvedCount
            });
        }

        // 4. Advance to Next Topic
        const hasNext = await advanceToNextTopic(page);
        if (!hasNext) {
            logger.info('Reached end of available lessons or navigation stopped.');
            break;
        }
    }

    logger.success(`Auto-Study session complete! Completed ${completedTopics} topics.`);
    return {
        completedTopics,
        sessionLog
    };
}
