import fs from 'fs';
import path from 'path';
import { config } from './config.js';
import { logger } from './logger.js';

const PROGRESS_FILE = path.resolve(config.dataDir, 'progress.json');

function ensureDataFile() {
    try {
        const dir = path.dirname(PROGRESS_FILE);
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }
        if (!fs.existsSync(PROGRESS_FILE)) {
            const initial = {
                lastUpdated: null,
                history: [],
                currentCourse: null,
                currentLesson: null,
                summaries: {}
            };
            fs.writeFileSync(PROGRESS_FILE, JSON.stringify(initial, null, 2), 'utf8');
        }
    } catch (err) {
        logger.warn(`Could not initialize progress file: ${err.message}`);
    }
}

export function loadProgress() {
    ensureDataFile();
    try {
        const data = fs.readFileSync(PROGRESS_FILE, 'utf8');
        return JSON.parse(data);
    } catch {
        return { history: [], summaries: {} };
    }
}

export function saveProgress(data) {
    ensureDataFile();
    try {
        data.lastUpdated = new Date().toISOString();
        fs.writeFileSync(PROGRESS_FILE, JSON.stringify(data, null, 2), 'utf8');
    } catch (err) {
        logger.error(`Failed to save progress: ${err.message}`);
    }
}

export function recordVisit(url, title, course = null, lesson = null) {
    const progress = loadProgress();
    const entry = {
        timestamp: new Date().toISOString(),
        url,
        title,
        course: course || progress.currentCourse || 'Networking Academy',
        lesson: lesson || progress.currentLesson || title
    };

    progress.history = progress.history || [];
    progress.history.push(entry);
    progress.lastVisited = entry;
    if (course) progress.currentCourse = course;
    if (lesson) progress.currentLesson = lesson;

    saveProgress(progress);
    logger.info(`Recorded learning progress for: ${entry.lesson}`);
}

export function recordSummary(lessonTitle, summary) {
    const progress = loadProgress();
    progress.summaries = progress.summaries || {};
    progress.summaries[lessonTitle] = {
        date: new Date().toISOString(),
        summary
    };
    saveProgress(progress);
    logger.success(`Saved summary for: ${lessonTitle}`);
}
