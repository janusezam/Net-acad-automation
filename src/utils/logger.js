import fs from 'fs';
import path from 'path';
import { config } from './config.js';

const LOG_DIR = config.logsDir || './logs';

// Ensure log directory exists
try {
    if (!fs.existsSync(LOG_DIR)) {
        fs.mkdirSync(LOG_DIR, { recursive: true });
    }
} catch {
    // Ignore initialization error
}

function redactSecrets(message) {
    if (typeof message !== 'string') {
        try {
            message = JSON.stringify(message);
        } catch {
            message = String(message);
        }
    }
    if (config.geminiApiKey && config.geminiApiKey.length > 5) {
        message = message.replaceAll(config.geminiApiKey, '[REDACTED_API_KEY]');
    }
    // Redact password patterns if present in text
    message = message.replace(/(password\s*[:=]\s*)([^\s&]+)/gi, '$1[REDACTED]');
    return message;
}

function writeToFile(level, text) {
    try {
        const timestamp = new Date().toISOString();
        const logPath = path.join(LOG_DIR, 'agent.log');
        fs.appendFileSync(logPath, `[${timestamp}] [${level}] ${text}\n`, 'utf8');
    } catch {
        // Fallback silently if logging to file fails
    }
}

export const logger = {
    info(msg, ...args) {
        const cleaned = redactSecrets([msg, ...args].join(' '));
        console.log(`\x1b[36m[INFO]\x1b[0m ${cleaned}`);
        writeToFile('INFO', cleaned);
    },
    success(msg, ...args) {
        const cleaned = redactSecrets([msg, ...args].join(' '));
        console.log(`\x1b[32m[SUCCESS]\x1b[0m ${cleaned}`);
        writeToFile('SUCCESS', cleaned);
    },
    warn(msg, ...args) {
        const cleaned = redactSecrets([msg, ...args].join(' '));
        console.warn(`\x1b[33m[WARN]\x1b[0m ${cleaned}`);
        writeToFile('WARN', cleaned);
    },
    error(msg, ...args) {
        const cleaned = redactSecrets([msg, ...args].join(' '));
        console.error(`\x1b[31m[ERROR]\x1b[0m ${cleaned}`);
        writeToFile('ERROR', cleaned);
    },
    debug(msg, ...args) {
        const cleaned = redactSecrets([msg, ...args].join(' '));
        if (process.env.DEBUG === 'true') {
            console.debug(`\x1b[90m[DEBUG]\x1b[0m ${cleaned}`);
        }
        writeToFile('DEBUG', cleaned);
    },
    redact(msg) {
        return redactSecrets(msg);
    }
};
