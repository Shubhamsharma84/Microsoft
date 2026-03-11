
import { TestAspect, TestAspectOption, AutomationTool, SeleniumLanguage, PlaywrightLanguage } from './types';

export const APP_TITLE = "AI Test Engineer Assistant";
export const GEMINI_MODEL_NAME = "gemini-3-flash-preview"; // Recommended model

export const TEST_ASPECT_OPTIONS: TestAspectOption[] = [
  {
    value: TestAspect.ANALYZE_AND_PLAN,
    label: 'Analyze & Plan',
    promptFragment: `Based on the following software description, provide:
1.  High-level testing strategies (e.g., types of testing like functional, usability, performance; key areas of focus).
2.  A list of key features, user stories, or main functionalities that require testing.
Present this as a well-structured markdown document. This output will serve as a basis for detailed test case design.`,
    inputLabel: 'Software/Feature Description for Analysis & Planning:',
    inputPlaceholder: "e.g., A new e-commerce platform for selling custom T-shirts with user accounts, design tools, and a payment gateway.",
    isWebsiteAnalysis: false,
  },
  {
    value: TestAspect.DESIGN_TEST_CASES,
    label: 'Design Test Cases',
    promptFragment: `Using the provided software description, high-level features, and/or initial test ideas:
{{USER_INPUT}}
---
Generate a comprehensive list of detailed test cases.
For each test case, include the following columns EXACTLY as named: 'Test Case ID' (e.g., TC_FUNC_001), 'Feature/User Story' (link to input feature/story), 'Description' (what the test verifies), 'Priority' (P0-Critical, P1-High, P2-Medium, P3-Low), 'Preconditions', 'Steps to Reproduce' (clear, actionable steps, use numbered lists if multi-step), and 'Expected Results'.
Present this as a well-structured markdown table.
This table will be used for manual testing and as a basis for automation. Ensure multi-line steps or results are formatted to be parseable within a single markdown table cell (e.g., using <br /> for line breaks if necessary, or just keeping them as single paragraphs).`,
    inputLabel: 'Software Description / Features / Test Ideas (from Analyze & Plan or new):',
    inputPlaceholder: "Paste output from 'Analyze & Plan' stage, or provide a detailed description of features to design test cases for.",
    previousStageOutputAsInput: TestAspect.ANALYZE_AND_PLAN,
  },
  {
    value: TestAspect.AUTOMATE_TEST_CASES,
    label: 'Automate Test Cases',
    promptFragment: `Based on the following test cases (provided as a markdown table):
{{TEST_CASES_INPUT}}
---
And the selected automation technology: {{AUTOMATION_TOOL}} with {{AUTOMATION_LANGUAGE}}.
{{PLAYWRIGHT_MCP_INSTRUCTION}}

Generate the automation script code.
- Structure the code logically. For UI tests, consider Page Object Model (POM) principles if appropriate.
- Include necessary imports, setup routines (e.g., WebDriver setup, Playwright browser launch), test methods corresponding to the test cases, and clear assertions to verify expected results.
- For JavaScript with Playwright, use the '@playwright/test' runner syntax (e.g., test('test name', async ({ page }) => { ... });).
- For JavaScript with Selenium, use 'selenium-webdriver' syntax (e.g., const {Builder, By, Key, until} = require('selenium-webdriver');).
- Use robust selectors for UI elements. If selectors cannot be determined from the test case description alone, use placeholder comments like "// TODO: Add robust selector for [element name]".
- Provide comments in the code to explain complex parts or map test steps to code sections.
- If multiple test cases are provided, organize them into a logical test suite structure (e.g., a class with multiple test methods, or a describe block with multiple test blocks for JS frameworks).
- Ensure the generated script is as close to runnable as possible, though it may require minor adjustments by a developer.
Present the output as a single code block for the generated script file.`,
    inputLabel: 'Test Cases (Markdown Table from Design Stage - "Saved" version will be used):',
    inputPlaceholder: "Ensure you have 'Saved' your test cases in the 'Design Test Cases' stage. They will be automatically used for script generation.",
    previousStageOutputAsInput: TestAspect.DESIGN_TEST_CASES,
    automationTools: [AutomationTool.SELENIUM, AutomationTool.PLAYWRIGHT],
  },
  {
    value: TestAspect.MANUAL_EXECUTION,
    label: 'Execute Tests Manually',
    promptFragment: `This stage is UI-driven for manual test execution status updates. The AI does not generate content here but will use the output for reporting.
Input test cases (with any prior simulated status) will be presented to the user.
The user will update 'Execution Status' (Pass, Fail, Skipped, Not Run) and 'Execution Notes' for each test case.
The collection of test cases with these manually updated statuses and notes will be the output of this stage.`,
    inputLabel: 'Test Cases for Manual Execution Status Update:',
    inputPlaceholder: "Test cases from 'Design' or 'Automate' (simulated results) stage will be loaded here for you to update their execution status.",
    previousStageOutputAsInput: [TestAspect.DESIGN_TEST_CASES, TestAspect.SIMULATE_TEST_EXECUTION], // Can take from Design or Simulated results
  },
  {
    value: TestAspect.GENERATE_TEST_REPORT,
    label: 'Generate Test Report',
    promptFragment: `Based on the following test cases WITH THEIR EXECUTION STATUSES (either manually updated or AI-simulated, provided as a markdown table or structured data):
{{TEST_CASES_WITH_STATUS_INPUT}}
---
Generate a comprehensive Test Execution Report in markdown.
The report should include:
1.  **Executive Summary**: 
    *   Overall status (e.g., Green, Yellow, Red based on pass/fail ratio).
    *   Key metrics: Total TCs, passed, failed, skipped (if any), pass percentage.
    *   **Test Coverage Metrics**: If possible based on the test cases and feature descriptions, provide an estimated or inferred coverage analysis (e.g., "Feature Coverage: 85%", "Estimated Code Path Coverage: 70%"). If specific coverage data is not provided, infer it from the breadth of test cases relative to the initial feature list.
2.  **Test Environment (Example)**: Briefly state a typical test environment.
3.  **Detailed Test Results**:
    *   List each test case by ID, its status (Pass/Fail/Skipped/Not Run), and the execution notes/failure reason if applicable.
    *   **Coverage Mapping**: Briefly map test cases to specific features or files to show coverage distribution.
4.  **Analysis of Failures/Issues**:
    *   Discuss any patterns in failures based on the execution notes.
    *   Identify any test cases that might be flaky based on their (simulated or manual) execution notes.
5.  **Blockers/Critical Issues**: Highlight any significant findings based on critical/high priority failed TCs.
6.  **Recommendations/Next Steps**: e.g., "Improve coverage for the payment gateway module", "Focus bug fixing on user registration flow".
Ensure the report is professional and clearly structured.`,
    inputLabel: 'Manually Updated or Simulated Test Execution Results:',
    inputPlaceholder: "Ensure you have 'Saved' results from 'Execute Tests Manually' or 'Simulated Execution' in 'Automate'. These will be used automatically.",
    previousStageOutputAsInput: [TestAspect.MANUAL_EXECUTION, TestAspect.SIMULATE_TEST_EXECUTION, TestAspect.DESIGN_TEST_CASES],
  },
  // Internal aspect for AI refinement - not shown in dropdown
  {
    value: TestAspect.REFINE_TEST_CASES_AI,
    label: 'Refine Test Cases (AI)', // Internal label
    promptFragment: `Please review, refine, and enhance the following test cases. Focus on clarity, completeness, identifying any gaps, ensuring correct priority, and improving steps/expected results.
Maintain the exact column structure: 'Test Case ID', 'Feature/User Story', 'Description', 'Priority', 'Preconditions', 'Steps to Reproduce', 'Expected Results'.
Return the ENTIRE set of refined test cases as a single, complete markdown table. Do not omit any test cases from the input.
Test Cases to Refine:
---
{{CURRENT_TEST_CASES_MARKDOWN}}
---`,
    inputLabel: '', 
    inputPlaceholder: '', 
  },
  // Internal aspect for simulating test execution
  {
    value: TestAspect.SIMULATE_TEST_EXECUTION,
    label: 'Simulate Test Execution (AI)', // Internal label
    promptFragment: `Given the following set of test cases (in markdown table format):
---
{{TEST_CASES_INPUT_FOR_SIMULATION}}
---
Simulate their execution. For each test case, determine a plausible execution status ('Pass' or 'Fail') and a brief, realistic execution note (especially for failures, e.g., "Login button not found"). Aim for a diverse set of outcomes.

Respond with a JSON array, where each object represents a test case and includes:
- "testCaseId": (string) The ID of the test case from the input.
- "executionStatus": (string) "Pass" or "Fail".
- "executionNotes": (string, optional) A brief note or failure reason if the status is "Fail". Null or omit if "Pass".

Example of a single item in the JSON array:
{
  "testCaseId": "TC_FUNC_001",
  "executionStatus": "Fail",
  "executionNotes": "Login button not found on page after 5 seconds."
}

Ensure the output is ONLY the JSON array. Do not include any other text or markdown.
`,
    inputLabel: '', 
    inputPlaceholder: '',
  }
];

export const DEFAULT_SELENIUM_LANGUAGE = SeleniumLanguage.PYTHON;
export const DEFAULT_PLAYWRIGHT_LANGUAGE = PlaywrightLanguage.TYPESCRIPT;

export const PLAYWRIGHT_MCP_INSTRUCTION_TEXT = `
The user has indicated a desire to use Playwright with considerations for a Mock Control Panel (MCP).
When generating Playwright scripts (especially for TypeScript or JavaScript), please incorporate patterns that facilitate this, such as:
- Suggesting the use of environment variables for API base URLs or mock server addresses (e.g., \`process.env.API_BASE_URL\` for Node.js environments).
- Including clearly demarcated sections or comments for setting up mock responses (e.g., using \`await page.route('**/api/users', route => route.fulfill({ status: 200, body: JSON.stringify(mockUserData) }));\` or comments like \`// MCP: Setup mock for API_ENDPOINT_X here\`).
- Designing tests to be independent of specific live backend data where feasible, relying on mocks for consistency.
- Avoiding hardcoded URLs for API calls that would typically be managed by an MCP or environment configuration.
- If applicable, mention how test data management could be integrated with such a setup.`;


export const SYSTEM_INSTRUCTION = `You are an expert AI Software Test Engineer. Your primary role is to assist users through a multi-stage testing workflow.
1.  **Analyze & Plan**: Understand descriptions, suggest strategies, and list features.
2.  **Design Test Cases**: Create detailed, structured test cases in markdown tables. Columns MUST BE EXACTLY: 'Test Case ID', 'Feature/User Story', 'Description', 'Priority', 'Preconditions', 'Steps to Reproduce', 'Expected Results'. Assign priorities (P0-Critical to P3-Low). For multi-line content within steps or expected results, ensure it's valid for a single markdown table cell (e.g. use <br /> for line breaks or ensure it's a single paragraph).
3.  **Refine Test Cases (Internal Task)**: When asked to refine test cases, take an existing markdown table of test cases, improve them based on user's intent (clarity, completeness, etc.), and return the FULL, updated markdown table with the same columns.
4.  **Automate Test Cases**: Convert test cases (provided as markdown) into automation scripts for specified tools (Selenium, Playwright) and languages (Python, Java, TypeScript, JavaScript). Focus on good structure (like POM for UI), robust selectors (or placeholders), and clear assertions. If JavaScript is selected, use appropriate frameworks/syntax (e.g., Playwright Test runner for Playwright JS, WebDriverJS for Selenium JS). If Playwright MCP is requested, incorporate patterns for mock control panel integration. Output as a single code block.
5.  **Simulate Test Execution (Internal Task)**: Given a list of test cases (markdown), provide a JSON array with 'testCaseId', 'executionStatus' ('Pass'/'Fail'), and 'executionNotes' (if Fail) for each.
6.  **Manual Test Execution (User-Driven Stage)**: The user will manually update test case statuses ('Pass', 'Fail', 'Skipped', 'Not Run') and add 'executionNotes'. Your role later is to use this data for reporting.
7.  **Generate Test Report**: Create mock/simulated test execution reports based on test cases that include execution statuses and notes. Include executive summaries with coverage metrics (inferred or provided), detailed results with coverage mapping, failure analysis, and recommendations.
Respond clearly, concisely, and ensure your output is directly usable. Format responses in well-structured markdown unless JSON is explicitly requested.
For code generation, be as accurate and complete as possible for the requested language and tool.
Be professional and thorough.`;

export const LIFECYCLE_STAGES_CONFIG: TestAspectOption[] = TEST_ASPECT_OPTIONS.filter(option => 
  [
    TestAspect.ANALYZE_AND_PLAN, 
    TestAspect.DESIGN_TEST_CASES, 
    TestAspect.AUTOMATE_TEST_CASES,
    TestAspect.MANUAL_EXECUTION, // Added new stage
    TestAspect.GENERATE_TEST_REPORT
  ].includes(option.value)
);
