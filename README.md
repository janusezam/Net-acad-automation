# NetAcad AI Agent 🌐🤖

An autonomous AI-powered browser automation assistant for **Cisco Networking Academy (NetAcad)** students and educators. Combining **Playwright** for browser automation and **Google Gemini** (`@google/genai`) for multi-step reasoning, this agent helps you navigate course lessons, summarize networking modules, analyze practice questions, and track learning progress directly from an interactive terminal CLI.

---

## 🌟 Key Features

- **Autonomous Agent Loop:** Translates natural-language instructions into controlled browser actions using explicit tool planning.
- **Course & Lesson Summaries:** Reads lesson content and extracts key concepts, definitions, protocol mechanisms, and exam takeaways.
- **Practice Question Breakdown:** Identifies multiple-choice practice questions and explains why correct answers are right and why distractors are wrong.
- **Controlled Tool Registry:** Strictly validated tool calling (`navigate_to_url`, `get_page_content`, `extract_headings`, `extract_links`, `click_element`, `fill_input`, `take_screenshot`).
- **Safety & Assessment Protection:** Hard guardrails prevent auto-submitting graded quizzes or exams without explicit human confirmation.
- **Privacy & Security First:** Never transmits or logs passwords, API keys, or authentication tokens. Automatically masks sensitive data in logs.
- **Local Learning Tracker:** Persists visited lessons, courses, and generated summaries to `data/progress.json`.

---

## 🛠️ Technology Stack

- **Runtime:** Node.js (ES Modules)
- **AI Engine:** Google Gemini Flash (`@google/genai`, configurable via `GEMINI_MODEL`, defaults to `gemini-3.8-flash`)
- **Browser Automation:** Playwright with Chromium
- **Configuration:** `dotenv`

---

## 📁 Project Structure

```
netacad-ai-agent/
├── src/
│   ├── ai/
│   │   ├── gemini.js         # Gemini API client with retries and rate limit handling
│   │   └── prompts.js        # System prompts, tool schemas, and learning templates
│   ├── browser/
│   │   ├── browser.js        # Chromium launch and browser context management
│   │   ├── navigation.js     # Page navigation and URL resolution
│   │   ├── pageReader.js     # Content, heading, link, and question extraction
│   │   └── actions.js        # Resilient click, fill, and screenshot actions
│   ├── agent/
│   │   ├── agent.js          # Core autonomous execution loop with step limits
│   │   ├── planner.js        # Gemini task planner interface
│   │   └── tools.js          # Tool definitions and safety guardrails
│   └── utils/
│       ├── config.js         # Environment config and validation
│       ├── logger.js         # File and console logger with automatic secret masking
│       └── tracker.js        # Local learning progress persistence
├── tests/
│   └── test-runner.js        # Full automated validation test suite
├── data/
│   └── progress.json         # Local learning history and summaries
├── logs/                     # Application logs and screenshots (git-ignored)
├── .env                      # Local secret keys (git-ignored)
├── .env.example              # Template configuration
├── .gitignore                # Protects sensitive files, logs, and sessions
├── index.js                  # Interactive terminal REPL
├── package.json              # Project scripts and dependencies
└── README.md                 # Project documentation
```

---

## 🚀 Getting Started

### 1. Prerequisites

- **Node.js**: v18.0.0 or higher
- **Cisco NetAcad Account**: Your standard NetAcad login credentials.
- **Google Gemini API Key**: Obtainable from [Google AI Studio](https://aistudio.google.com/).

### 2. Installation

Clone the repository and install dependencies:

```bash
git clone https://github.com/janusezam/Net-acad-automation.git
cd netacad-ai-agent
npm install
```

Install Playwright browsers (if not already installed):

```bash
npx playwright install chromium
```

### 3. Environment Configuration

Create a `.env` file in the root directory (you can copy `.env.example`):

```bash
cp .env.example .env
```

Configure the environment variables in `.env`:

```env
# Google Gemini Configuration
GEMINI_API_KEY=your_actual_gemini_api_key_here
GEMINI_MODEL=gemini-3.8-flash

# Browser Settings (set to false to watch browser actions live)
BROWSER_HEADLESS=false
```

---

## 💻 Running the Application

Start the interactive terminal CLI:

```bash
npm start
```

### Interactive Commands

Once launched, you can interact with the agent using natural language or quick commands:

| Command / Prompt | Description |
| :--- | :--- |
| `Open NetAcad` | Launches browser and navigates to the Cisco NetAcad homepage |
| `Summarize my current lesson` | Extracts visible lesson text and produces a structured study summary |
| `Explain this networking question` | Analyzes questions on the current page and explains concepts step-by-step |
| `progress` | Displays your learning history and saved summaries from `data/progress.json` |
| `screenshot` | Captures a screenshot of the active browser window into `logs/screenshots/` |
| `help` | Prints the banner and example instructions |
| `exit` | Closes the browser cleanly and exits the program |

---

## 🔐 Authentication & NetAcad Login

When accessing enrolled courses or private NetAcad modules:
1. Start the agent with `npm start` (with `BROWSER_HEADLESS=false`).
2. Instruct the agent: `Open NetAcad`.
3. In the opened Chromium window, **log in manually** with your NetAcad credentials.
4. Complete any Multi-Factor Authentication (MFA) prompts.
5. Once logged in, return to the terminal and instruct the agent to navigate your courses!

> **Security Note:** The agent never requests, stores, or inputs your NetAcad password.

---

## 🧪 Testing & Verification

Run the comprehensive automated test suite:

```bash
npm test
```

The test runner validates:
1. Configuration loading and API key presence.
2. Sensitive data redaction in logging.
3. Local JSON learning progress tracker.
4. Tool guardrails (verifying quiz submission blocks).
5. Playwright Chromium launch, navigation, and DOM content extraction.
6. Real Gemini API model connectivity and prompt response.

---

## 🛡️ Security & Assessment Policy

- **No Graded Submissions:** Built-in safeguards actively block automated clicks on elements labeled `Submit Quiz`, `Submit Exam`, or `Finish Attempt`.
- **No CAPTCHA / Anti-Bot Bypassing:** All authentication flows are handled legitimately by the user in the visible browser context.
- **Git Protection:** `.env`, authentication contexts, session data, and logs are excluded from source control via `.gitignore`.
