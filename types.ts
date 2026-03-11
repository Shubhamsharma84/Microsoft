
export enum TestAspect {
  ANALYZE_AND_PLAN = 'ANALYZE_AND_PLAN',
  DESIGN_TEST_CASES = 'DESIGN_TEST_CASES',
  AUTOMATE_TEST_CASES = 'AUTOMATE_TEST_CASES',
  MANUAL_EXECUTION = 'MANUAL_EXECUTION', // New aspect for manual test execution
  GENERATE_TEST_REPORT = 'GENERATE_TEST_REPORT',
  REFINE_TEST_CASES_AI = 'REFINE_TEST_CASES_AI', // Not user-selectable, internal for refinement
  SIMULATE_TEST_EXECUTION = 'SIMULATE_TEST_EXECUTION', // Internal for execution simulation
}

export enum AutomationTool {
  SELENIUM = 'SELENIUM',
  PLAYWRIGHT = 'PLAYWRIGHT',
}

export enum SeleniumLanguage {
  PYTHON = 'Python',
  JAVA = 'Java',
  JAVASCRIPT = 'JavaScript',
}

export enum PlaywrightLanguage {
  TYPESCRIPT = 'TypeScript',
  PYTHON = 'Python',
  JAVASCRIPT = 'JavaScript',
}

export type ExecutionStatus = 'Pass' | 'Fail' | 'Skipped' | 'Not Run' | null;


export interface TestAspectOption {
  value: TestAspect;
  label: string;
  promptFragment: string; // Used if this stage involves direct AI generation
  inputLabel: string;
  inputPlaceholder: string;
  isWebsiteAnalysis?: boolean; 
  previousStageOutputAsInput?: TestAspect | TestAspect[]; // Which previous stage(s) output can be used
  automationTools?: AutomationTool[]; 
  isPlaywrightMCP?: boolean; 
}

export interface TestCase {
  internalId: string; 
  testCaseId: string;
  featureUserStory: string;
  description: string;
  priority: string; 
  preconditions: string;
  stepsToReproduce: string;
  expectedResults: string;
}

export type TestCaseWithExecutionStatus = TestCase & {
  executionStatus?: ExecutionStatus;
  executionNotes?: string | null; // Renamed from failureReason for broader use (manual notes, actual results)
};

export interface LastAutomationSettings {
  tool: AutomationTool;
  language: SeleniumLanguage | PlaywrightLanguage;
  isMCP: boolean;
}
