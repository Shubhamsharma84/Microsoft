
import { GoogleGenAI } from "@google/genai";
import { TestAspect, AutomationTool, SeleniumLanguage, PlaywrightLanguage } from '../types';
import { SYSTEM_INSTRUCTION, TEST_ASPECT_OPTIONS, GEMINI_MODEL_NAME, PLAYWRIGHT_MCP_INSTRUCTION_TEXT } from '../constants';

const API_KEY = process.env.GEMINI_API_KEY;

if (!API_KEY) {
  console.error("GEMINI_API_KEY is not configured. AI features will not work.");
}

const ai = new GoogleGenAI({ apiKey: API_KEY! });

export const generateTestInsights = async (
  mainInput: string,
  aspect: TestAspect,
  url?: string,
  automationTool?: AutomationTool,
  automationLanguage?: SeleniumLanguage | PlaywrightLanguage,
  isPlaywrightMCP?: boolean
): Promise<string> => {
  if (!API_KEY) {
    throw new Error("API_KEY not configured. Cannot contact AI service.");
  }

  const selectedOption = TEST_ASPECT_OPTIONS.find(opt => opt.value === aspect);
  if (!selectedOption) {
    throw new Error(`Invalid test aspect selected: ${aspect}`);
  }

  let promptContent = selectedOption.promptFragment;

  // Replace placeholders based on the aspect
  if (selectedOption.isWebsiteAnalysis && url) {
    promptContent = promptContent.replace('{{WEBSITE_URL}}', url);
    promptContent = promptContent.replace('{{USER_DESCRIPTION_FOR_WEBSITE}}', mainInput || 'No specific features provided by user.');
  } else if (aspect === TestAspect.AUTOMATE_TEST_CASES && automationTool && automationLanguage) {
    promptContent = promptContent.replace('{{TEST_CASES_INPUT}}', mainInput);
    promptContent = promptContent.replace('{{AUTOMATION_TOOL}}', automationTool);
    promptContent = promptContent.replace('{{AUTOMATION_LANGUAGE}}', automationLanguage);
    if (automationTool === AutomationTool.PLAYWRIGHT && isPlaywrightMCP) {
      promptContent = promptContent.replace('{{PLAYWRIGHT_MCP_INSTRUCTION}}', PLAYWRIGHT_MCP_INSTRUCTION_TEXT);
    } else {
      promptContent = promptContent.replace('{{PLAYWRIGHT_MCP_INSTRUCTION}}', ''); // Remove placeholder if not MCP or not Playwright
    }
  } else if (aspect === TestAspect.REFINE_TEST_CASES_AI) {
    promptContent = promptContent.replace('{{CURRENT_TEST_CASES_MARKDOWN}}', mainInput);
  } else if (aspect === TestAspect.SIMULATE_TEST_EXECUTION) { // Added for SIMULATE_TEST_EXECUTION
    promptContent = promptContent.replace('{{TEST_CASES_INPUT_FOR_SIMULATION}}', mainInput);
  } else if (promptContent.includes('{{USER_INPUT}}')) {
    promptContent = promptContent.replace('{{USER_INPUT}}', mainInput);
  } else if (aspect === TestAspect.GENERATE_TEST_REPORT && promptContent.includes('{{TEST_CASES_WITH_STATUS_INPUT}}')) { // Corrected placeholder for Generate Report
    promptContent = promptContent.replace('{{TEST_CASES_WITH_STATUS_INPUT}}', mainInput);
  }
  // For ANALYZE_AND_PLAN, the promptFragment is used directly with mainInput being the description.

  try {
    const response = await ai.models.generateContent({
        model: GEMINI_MODEL_NAME,
        contents: promptContent, 
        config: {
            systemInstruction: SYSTEM_INSTRUCTION,
        }
    });
    
    // Ensure response and text are not undefined before returning
    if (response && typeof response.text === 'string') {
        return response.text;
    } else {
        // Fallback for unexpected response structure
        console.warn("Gemini API response or response.text is undefined. Full response:", response);
        // Attempt to find text in candidates if available (older structure, but good fallback)
        if (response && response.candidates && response.candidates[0] && response.candidates[0].content && response.candidates[0].content.parts && response.candidates[0].content.parts[0] && typeof response.candidates[0].content.parts[0].text === 'string') {
          return response.candidates[0].content.parts[0].text;
        }
        return "AI response was empty or in an unexpected format.";
    }

  } catch (error: any) {
    console.error("Error calling Gemini API:", error);
    if (error.message && error.message.toLowerCase().includes("api key not valid")) {
        throw new Error("The configured API Key is invalid or not authorized for the Gemini API. Please check your API_KEY environment variable and Google Cloud project setup.");
    }
    if (error.message && error.message.toLowerCase().includes("quota")) {
        throw new Error("API quota exceeded. Please check your Google Cloud console for quota limits or wait and try again later.");
    }
    throw new Error(`Failed to generate insights from AI: ${error.message || 'Unknown error during API call'}`);
  }
};
