import dotenv from 'dotenv';
dotenv.config();

export const config = {
    geminiApiKey: process.env.GEMINI_API_KEY || '',
    geminiModel: process.env.GEMINI_MODEL || 'gemini-3.7-flash',
    headless: process.env.BROWSER_HEADLESS === 'true',
    netacadUrl: process.env.NETACAD_BASE_URL || 'https://www.netacad.com/',
    maxAgentSteps: parseInt(process.env.MAX_AGENT_STEPS || '12', 10),
    dataDir: './data',
    logsDir: './logs',
    browserDataDir: './browser-data'
};

export function validateConfig() {
    const issues = [];
    if (!config.geminiApiKey) {
        issues.push('Missing GEMINI_API_KEY in environment variables or .env file.');
    }
    return {
        isValid: issues.length === 0,
        issues
    };
}
