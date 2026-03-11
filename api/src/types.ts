export enum TestAspect {
  ANALYZE_AND_PLAN = 'ANALYZE_AND_PLAN',
  DESIGN_TEST_CASES = 'DESIGN_TEST_CASES',
  AUTOMATE_TEST_CASES = 'AUTOMATE_TEST_CASES',
  MANUAL_EXECUTION = 'MANUAL_EXECUTION',
  GENERATE_TEST_REPORT = 'GENERATE_TEST_REPORT',
  REFINE_TEST_CASES_AI = 'REFINE_TEST_CASES_AI',
  SIMULATE_TEST_EXECUTION = 'SIMULATE_TEST_EXECUTION',
}

export type AutomationTool = 'SELENIUM' | 'PLAYWRIGHT';
export type SeleniumLanguage = 'Python' | 'Java' | 'JavaScript';
export type PlaywrightLanguage = 'TypeScript' | 'Python' | 'JavaScript';

export interface GenerateInsightsRequest {
  mainInput: string;
  aspect: TestAspect;
  url?: string;
  automationTool?: AutomationTool;
  automationLanguage?: SeleniumLanguage | PlaywrightLanguage;
  isPlaywrightMCP?: boolean;
}

export interface GenerateInsightsResponse {
  text: string;
  error?: string;
}
