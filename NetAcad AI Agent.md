# PROJECT: NetAcad AI Agent
## Autonomous Browser Automation Using Playwright and Google Gemini

Act as a senior full-stack developer, AI agent engineer, and browser automation specialist.

Your task is to fully implement, configure, and test a functional AI-powered browser automation agent for Cisco Networking Academy (NetAcad).

I have already created the project folder on my Desktop named `netacad-ai-agent`.

I have also initialized Node.js and installed these dependencies:

- playwright
- @google/genai
- dotenv

Chromium has already been installed through Playwright.

The project uses Node.js with ES Modules.

IMPORTANT: Do not just explain how to implement the project. Inspect the existing workspace, write the actual source code, create missing files and folders, configure the application, execute tests, and fix errors.

---

# 1. TECHNOLOGY STACK

Use the following technologies:

- Node.js
- JavaScript (ES Modules)
- Playwright
- Google Gemini API
- Chromium
- dotenv

Use the official Google Gen AI SDK: `@google/genai`.

Use a currently supported Gemini Flash model available to the configured API key. Do not assume that a particular model name is available. Make the model configurable through environment variables.

---

# 2. PROJECT STRUCTURE

Create and organize the following structure:

netacad-ai-agent/
│
├── src/
│   ├── ai/
│   │   ├── gemini.js
│   │   └── prompts.js
│   │
│   ├── browser/
│   │   ├── browser.js
│   │   ├── navigation.js
│   │   ├── pageReader.js
│   │   └── actions.js
│   │
│   ├── agent/
│   │   ├── agent.js
│   │   ├── planner.js
│   │   └── tools.js
│   │
│   └── utils/
│       ├── logger.js
│       └── config.js
│
├── data/
│   └── progress.json
│
├── logs/
│
├── .env
├── .env.example
├── .gitignore
├── index.js
├── package.json
└── README.md

Preserve existing working files and dependencies. Do not overwrite working configurations unnecessarily.

---

# 3. GEMINI AI INTEGRATION

Implement a Gemini service that:

- Reads the API key from GEMINI_API_KEY.
- Reads the model name from GEMINI_MODEL.
- Sends prompts to Gemini.
- Receives and processes model responses.
- Handles API errors and rate limits.
- Handles missing API keys gracefully.
- Never exposes the API key in logs or terminal output.

Create a configurable AI service.

The AI must be able to:
- Understand natural-language instructions.
- Analyze webpage content.
- Summarize course lessons.
- Identify questions and available answer choices.
- Explain concepts in simple language.
- Plan browser actions using explicitly defined tools.

Do not allow arbitrary AI-generated JavaScript execution.

---

# 4. PLAYWRIGHT BROWSER CONTROLLER

Implement a browser controller with these capabilities:

1. Launch Chromium.
2. Open NetAcad.
3. Navigate between pages.
4. Read visible webpage content.
5. Extract page titles and headings.
6. Identify links, buttons, and form elements.
7. Capture screenshots for debugging.
8. Handle loading states and timeouts.
9. Maintain browser session state where appropriate.
10. Gracefully close the browser.

Use reliable Playwright locators such as:
- getByRole()
- getByText()
- getByLabel()
- locator()

Avoid fragile selectors whenever possible.

Use persistent browser context only when necessary. Protect stored authentication data and never commit it to Git.

---

# 5. AI AGENT ARCHITECTURE

Implement an agent loop:

USER INSTRUCTION
       ↓
GEMINI AI
       ↓
TASK PLANNER
       ↓
AVAILABLE BROWSER TOOLS
       ↓
PLAYWRIGHT
       ↓
WEBPAGE OBSERVATION
       ↓
GEMINI ANALYSIS
       ↓
NEXT ACTION OR FINAL RESPONSE

The agent should use a controlled tool-calling system.

Available tools should include:

- navigate_to_url
- get_page_content
- get_page_title
- extract_headings
- extract_links
- click_element
- fill_input
- take_screenshot
- wait_for_element

Gemini must only select from explicitly defined tools.

Validate every tool call before execution.

Add reasonable execution limits to prevent infinite loops.

---

# 6. NETACAD INTEGRATION

The agent should be able to:

- Open the Cisco Networking Academy website.
- Navigate course pages.
- Identify enrolled courses.
- Read available lessons.
- Extract lesson text.
- Summarize modules.
- Identify practice questions.
- Analyze multiple-choice options.
- Explain why an answer is correct or incorrect.
- Help users understand networking concepts.
- Track learning progress when observable.

Do not assume NetAcad has a particular page structure or selector.

Inspect the actual website before implementing site-specific interactions.

Do not bypass CAPTCHAs, authentication controls, access restrictions, or security mechanisms.

For authentication:
- Allow the user to log in manually.
- Never ask for or store the user's password in source code.
- Do not attempt to bypass multi-factor authentication.
- Reuse the authenticated browser session only with the user's permission.

---

# 7. AUTONOMOUS OPERATION

The agent should independently perform permitted browsing and learning tasks.

Examples:

Instruction: "Open my networking course and summarize Module 3."

Expected behavior:
1. Open NetAcad.
2. Inspect the current page.
3. Identify the appropriate course.
4. Navigate to Module 3.
5. Extract visible lesson content.
6. Send the content to Gemini.
7. Generate an organized summary.
8. Display the summary in the terminal.

Instruction: "Find the practice questions in this lesson and explain the answers."

Expected behavior:
1. Inspect the current lesson.
2. Identify available practice questions.
3. Extract the question and choices.
4. Ask Gemini to analyze them.
5. Explain the reasoning.
6. Present the result to the user.

IMPORTANT ASSESSMENT RESTRICTIONS:

- The agent may assist with learning, explanations, and permitted practice activities.
- Do not automatically submit graded quizzes, exams, or assessments.
- Require explicit human confirmation before any graded submission.
- Do not bypass assessment restrictions or manipulate course completion records.
- Never claim an activity was completed if it was not verified.

---

# 8. LEARNING PROGRESS TRACKER

Implement a local JSON progress tracker.

Track information such as:

- Course name.
- Module name.
- Lesson title.
- Last visited page.
- Date accessed.
- Summary generated.
- Learning activity status, if observable.

Store progress in data/progress.json.

Do not fabricate completion status or claim that NetAcad has recorded progress unless verified.

---

# 9. USER INTERFACE

For the first version, create a terminal-based interface.

The application should support interactive commands.

Example:

NETACAD AI AGENT
================

Status: Connected

What would you like me to do?

> Open NetAcad.

> Summarize my current lesson.

> Explain this networking question.

> Show my learning progress.

> Take a screenshot.

> Exit.

Provide readable output and useful error messages.

Do not expose API keys, authentication tokens, or sensitive session data.

---

# 10. CONFIGURATION

Configure the .env file with:

GEMINI_API_KEY=
GEMINI_MODEL=

Create .env.example with placeholder values only.

Ensure .gitignore excludes:

node_modules/
.env
playwright-report/
test-results/
logs/
browser-data/
playwright/.auth/

Never replace or erase my actual API key if one is already configured.

If the API key is missing, ask me to configure it rather than inventing one.

---

# 11. PACKAGE.JSON

Add appropriate npm scripts:

- npm start
- npm run dev
- npm test

Use appropriate dependencies and scripts.

Do not install unnecessary frameworks or packages.

---

# 12. TESTING AND VALIDATION

After implementation:

1. Inspect package.json.
2. Verify all required dependencies.
3. Check ES Module configuration.
4. Validate JavaScript syntax.
5. Test Gemini API connectivity if the API key is configured.
6. Test Playwright Chromium launch.
7. Test navigation to the NetAcad homepage.
8. Test page-content extraction.
9. Test Gemini analysis of sample webpage content.
10. Verify error handling.
11. Verify sensitive information is not printed.
12. Verify the README instructions.

Fix any errors you encounter.

Do not claim successful tests unless they were actually executed.

If a test requires authentication, manual intervention, or an unavailable API, explain that limitation.

---

# 13. README DOCUMENTATION

Create a complete README.md explaining:

- Project overview.
- Technologies.
- Installation.
- Environment configuration.
- Gemini API setup.
- Running the application.
- Browser authentication.
- Available commands.
- Agent architecture.
- Troubleshooting.
- Security considerations.

Keep instructions beginner-friendly.

---

# 14. IMPLEMENTATION RULES

Follow these rules throughout development:

1. Inspect the existing workspace before modifying anything.
2. Reuse installed packages.
3. Create missing files automatically.
4. Implement actual working code, not placeholders.
5. Do not delete existing user files.
6. Do not expose secrets.
7. Use modular, maintainable code.
8. Avoid unnecessary complexity.
9. Test every major component.
10. Do not fabricate test results.
11. Ask for my approval before destructive operations or actions involving graded submissions.
12. If an external service requires manual setup, clearly tell me what to do.

---

# FINAL OBJECTIVE

Deliver a working first version of NetAcad AI Agent.

I want to be able to run:

npm start

Then give the AI an instruction such as:

"Open Cisco NetAcad, navigate to my networking course, read the current lesson, and summarize the important concepts."

The agent should use Gemini for reasoning and Playwright for browser automation.

Start by inspecting the workspace, then implement the complete project in stages. Continue through implementation and testing rather than stopping after generating the folder structure.

At the end, provide:
- Files created or modified.
- Features implemented.
- Tests actually passed.
- Any remaining manual configuration.
- Exact commands to run the finished application.