import { TestAspect } from './types';

const TEST_ASPECT_PROMPTS: Record<string, string> = {
  [TestAspect.ANALYZE_AND_PLAN]: `Based on the following software description:
{{USER_INPUT}}
---
Provide:
1.  High-level testing strategies (e.g., types of testing like functional, usability, performance; key areas of focus).
2.  A list of key features, user stories, or main functionalities that require testing.
Present this as a well-structured markdown document. This output will serve as a basis for detailed test case design.`,

  [TestAspect.DESIGN_TEST_CASES]: `Using the provided software description, high-level features, and/or initial test ideas:
{{USER_INPUT}}
---
Generate a comprehensive list of detailed test cases.
For each test case, include the following columns EXACTLY as named: 'Test Case ID' (e.g., TC_FUNC_001), 'Feature/User Story' (link to input feature/story), 'Description' (what the test verifies), 'Priority' (P0-Critical, P1-High, P2-Medium, P3-Low), 'Preconditions', 'Steps to Reproduce' (clear, actionable steps, use numbered lists if multi-step), and 'Expected Results'.
Present this as a well-structured markdown table.`,

  [TestAspect.AUTOMATE_TEST_CASES]: `Based on the following test cases (provided as a markdown table):
{{TEST_CASES_INPUT}}
---
And the selected automation technology: {{AUTOMATION_TOOL}} with {{AUTOMATION_LANGUAGE}}.
{{PLAYWRIGHT_MCP_INSTRUCTION}}
Generate the automation script code. Structure the code logically. Use Page Object Model (POM) if appropriate. Include imports, setup, test methods, and assertions. Present as a single code block.`,

  [TestAspect.GENERATE_TEST_REPORT]: `Based on the following test cases WITH THEIR EXECUTION STATUSES (markdown table or structured data):
{{TEST_CASES_WITH_STATUS_INPUT}}
---
Generate a comprehensive Test Execution Report in markdown. Include: Executive Summary (status, metrics, coverage), Test Environment, Detailed Results, Failure Analysis, Blockers, Recommendations.`,

  [TestAspect.REFINE_TEST_CASES_AI]: `Review, refine, and enhance the following test cases. Maintain columns: 'Test Case ID', 'Feature/User Story', 'Description', 'Priority', 'Preconditions', 'Steps to Reproduce', 'Expected Results'. Return the ENTIRE set as a single markdown table.
---
{{CURRENT_TEST_CASES_MARKDOWN}}
---`,

  [TestAspect.SIMULATE_TEST_EXECUTION]: `Given the following test cases (markdown table):
---
{{TEST_CASES_INPUT_FOR_SIMULATION}}
---
Simulate their execution. For each test case, determine 'Pass' or 'Fail' and a brief execution note. Respond with ONLY a JSON array: [{"testCaseId":"...","executionStatus":"Pass"|"Fail","executionNotes":"..."}]. No other text.`,
};

const PLAYWRIGHT_MCP_INSTRUCTION = `
The user has indicated a desire to use Playwright with considerations for a Mock Control Panel (MCP).
When generating Playwright scripts, incorporate: environment variables for API base URLs, clearly demarcated sections for mock responses (e.g., page.route), and design tests to be independent of live backend where feasible.`;

export const SYSTEM_INSTRUCTION = `You are an expert AI Software Test Engineer. Your role is to assist through a multi-stage testing workflow.
1. Analyze & Plan: Suggest strategies and list features.
2. Design Test Cases: Create detailed test cases in markdown tables with columns: Test Case ID, Feature/User Story, Description, Priority, Preconditions, Steps to Reproduce, Expected Results.
3. Refine Test Cases: Improve existing test cases and return the full markdown table.
4. Automate Test Cases: Convert test cases to Selenium/Playwright scripts with good structure and assertions.
5. Simulate Test Execution: Return a JSON array with testCaseId, executionStatus (Pass/Fail), executionNotes.
6. Generate Test Report: Create execution reports with executive summary, metrics, detailed results, and recommendations.
Respond in well-structured markdown unless JSON is explicitly requested. Be professional and thorough.`;

export function buildPrompt(
  aspect: TestAspect,
  mainInput: string,
  options?: {
    url?: string;
    automationTool?: string;
    automationLanguage?: string;
    isPlaywrightMCP?: boolean;
  }
): string {
  let prompt = TEST_ASPECT_PROMPTS[aspect] ?? mainInput;

  if (aspect === TestAspect.DESIGN_TEST_CASES || aspect === TestAspect.ANALYZE_AND_PLAN) {
    prompt = prompt.replace(/\{\{USER_INPUT\}\}/g, mainInput || 'No description provided.');
  } else if (aspect === TestAspect.AUTOMATE_TEST_CASES && options?.automationTool && options?.automationLanguage) {
    prompt = prompt
      .replace('{{TEST_CASES_INPUT}}', mainInput)
      .replace('{{AUTOMATION_TOOL}}', options.automationTool)
      .replace('{{AUTOMATION_LANGUAGE}}', options.automationLanguage)
      .replace('{{PLAYWRIGHT_MCP_INSTRUCTION}}', options.isPlaywrightMCP ? PLAYWRIGHT_MCP_INSTRUCTION : '');
  } else if (aspect === TestAspect.REFINE_TEST_CASES_AI) {
    prompt = prompt.replace('{{CURRENT_TEST_CASES_MARKDOWN}}', mainInput);
  } else if (aspect === TestAspect.SIMULATE_TEST_EXECUTION) {
    prompt = prompt.replace('{{TEST_CASES_INPUT_FOR_SIMULATION}}', mainInput);
  } else if (aspect === TestAspect.GENERATE_TEST_REPORT) {
    prompt = prompt.replace('{{TEST_CASES_WITH_STATUS_INPUT}}', mainInput);
  } else if (prompt.includes('{{')) {
    prompt = prompt.replace('{{USER_INPUT}}', mainInput);
  }

  if (options?.url && prompt.includes('{{WEBSITE_URL}}')) {
    prompt = prompt.replace('{{WEBSITE_URL}}', options.url).replace('{{USER_DESCRIPTION_FOR_WEBSITE}}', mainInput || 'No specific features provided.');
  }

  return prompt;
}
