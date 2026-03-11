import { GoogleGenAI } from "@google/genai";
import { TestAspect, AutomationTool, SeleniumLanguage, PlaywrightLanguage } from '../types';
import { SYSTEM_INSTRUCTION, TEST_ASPECT_OPTIONS, GEMINI_MODEL_NAME, PLAYWRIGHT_MCP_INSTRUCTION_TEXT } from '../constants';

// When deployed to Azure, use the Azure Functions API (Azure AI / Azure OpenAI). No API key needed in frontend.
const API_BASE_URL = typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_URL ? (import.meta.env.VITE_API_URL as string).replace(/\/$/, '') : '';

const GEMINI_API_KEY = typeof process !== 'undefined' ? process.env.GEMINI_API_KEY : undefined;
const ai = GEMINI_API_KEY ? new GoogleGenAI({ apiKey: GEMINI_API_KEY }) : null;

if (!API_BASE_URL && !GEMINI_API_KEY) {
  console.warn("Neither VITE_API_URL (Azure backend) nor GEMINI_API_KEY is configured. AI features will not work.");
}

function buildPromptContent(
  mainInput: string,
  aspect: TestAspect,
  url?: string,
  automationTool?: AutomationTool,
  automationLanguage?: SeleniumLanguage | PlaywrightLanguage,
  isPlaywrightMCP?: boolean
): string {
  const selectedOption = TEST_ASPECT_OPTIONS.find(opt => opt.value === aspect);
  if (!selectedOption) throw new Error(`Invalid test aspect selected: ${aspect}`);

  let promptContent = selectedOption.promptFragment;

  if (selectedOption.isWebsiteAnalysis && url) {
    promptContent = promptContent.replace('{{WEBSITE_URL}}', url);
    promptContent = promptContent.replace('{{USER_DESCRIPTION_FOR_WEBSITE}}', mainInput || 'No specific features provided by user.');
  } else if (aspect === TestAspect.AUTOMATE_TEST_CASES && automationTool && automationLanguage) {
    promptContent = promptContent.replace('{{TEST_CASES_INPUT}}', mainInput);
    promptContent = promptContent.replace('{{AUTOMATION_TOOL}}', automationTool);
    promptContent = promptContent.replace('{{AUTOMATION_LANGUAGE}}', automationLanguage);
    promptContent = promptContent.replace('{{PLAYWRIGHT_MCP_INSTRUCTION}}',
      automationTool === AutomationTool.PLAYWRIGHT && isPlaywrightMCP ? PLAYWRIGHT_MCP_INSTRUCTION_TEXT : '');
  } else if (aspect === TestAspect.REFINE_TEST_CASES_AI) {
    promptContent = promptContent.replace('{{CURRENT_TEST_CASES_MARKDOWN}}', mainInput);
  } else if (aspect === TestAspect.SIMULATE_TEST_EXECUTION) {
    promptContent = promptContent.replace('{{TEST_CASES_INPUT_FOR_SIMULATION}}', mainInput);
  } else if (aspect === TestAspect.GENERATE_TEST_REPORT && promptContent.includes('{{TEST_CASES_WITH_STATUS_INPUT}}')) {
    promptContent = promptContent.replace('{{TEST_CASES_WITH_STATUS_INPUT}}', mainInput);
  } else if (promptContent.includes('{{USER_INPUT}}')) {
    promptContent = promptContent.replace('{{USER_INPUT}}', mainInput);
  }

  return promptContent;
}

/** Call Azure Functions backend (Azure AI / Azure OpenAI). Used when VITE_API_URL is set (e.g. production). */
async function callAzureBackend(
  mainInput: string,
  aspect: TestAspect,
  url?: string,
  automationTool?: AutomationTool,
  automationLanguage?: SeleniumLanguage | PlaywrightLanguage,
  isPlaywrightMCP?: boolean
): Promise<string> {
  const res = await fetch(`${API_BASE_URL}/generate-insights`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      mainInput,
      aspect,
      url,
      automationTool,
      automationLanguage,
      isPlaywrightMCP,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `API error: ${res.status}`);
  }
  return (data as { text?: string }).text ?? '';
}

/** Call Gemini directly (local dev when GEMINI_API_KEY is set and VITE_API_URL is not). */
async function callGemini(
  mainInput: string,
  aspect: TestAspect,
  url?: string,
  automationTool?: AutomationTool,
  automationLanguage?: SeleniumLanguage | PlaywrightLanguage,
  isPlaywrightMCP?: boolean
): Promise<string> {
  if (!ai || !GEMINI_API_KEY) {
    throw new Error("Gemini API is not configured. Set GEMINI_API_KEY or use Azure backend (VITE_API_URL).");
  }
  const promptContent = buildPromptContent(mainInput, aspect, url, automationTool, automationLanguage, isPlaywrightMCP);

  const response = await ai.models.generateContent({
    model: GEMINI_MODEL_NAME,
    contents: promptContent,
    config: { systemInstruction: SYSTEM_INSTRUCTION },
  });

  if (response && typeof response.text === 'string') return response.text;
  if (response?.candidates?.[0]?.content?.parts?.[0] && typeof response.candidates[0].content.parts[0].text === 'string') {
    return response.candidates[0].content.parts[0].text;
  }
  return "AI response was empty or in an unexpected format.";
}

export const generateTestInsights = async (
  mainInput: string,
  aspect: TestAspect,
  url?: string,
  automationTool?: AutomationTool,
  automationLanguage?: SeleniumLanguage | PlaywrightLanguage,
  isPlaywrightMCP?: boolean
): Promise<string> => {
  if (aspect === TestAspect.MANUAL_EXECUTION) {
    return Promise.resolve('Manual execution stage has no AI response.');
  }

  if (API_BASE_URL) {
    return callAzureBackend(mainInput, aspect, url, automationTool, automationLanguage, isPlaywrightMCP);
  }
  return callGemini(mainInput, aspect, url, automationTool, automationLanguage, isPlaywrightMCP);
};
