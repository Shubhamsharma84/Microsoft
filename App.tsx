
import React, { useState, useCallback, useEffect } from 'react';
import Header from './components/Header';
import Footer from './components/Footer';
import InputForm from './components/InputForm';
import OutputDisplay from './components/OutputDisplay';
import TestLifecycleStepper from './components/TestLifecycleStepper';
import { generateTestInsights } from './services/geminiService';
import { TestAspect, TestAspectOption, AutomationTool, SeleniumLanguage, PlaywrightLanguage, TestCase, TestCaseWithExecutionStatus, ExecutionStatus, LastAutomationSettings } from './types';
import { TEST_ASPECT_OPTIONS } from './constants';
import { parseMarkdownToTestCases, convertTestCasesToMarkdown } from './utils/testCaseParser';

type StageOutputs = {
  [key in TestAspect]?: string; 
};

const App: React.FC = () => {
  const [aiResponse, setAiResponse] = useState<string | null>(null); 
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  
  const [currentTestAspect, setCurrentTestAspect] = useState<TestAspect>(TEST_ASPECT_OPTIONS[0].value);
  const [stageOutputs, setStageOutputs] = useState<StageOutputs>({}); 
  const [stageInputs, setStageInputs] = useState<{[key: string]: string}>({}); 
  const [currentStageInputText, setCurrentStageInputText] = useState<string>('');

  // Design Stage
  const [designedTestCases, setDesignedTestCases] = useState<TestCase[] | null>(null); 
  const [isLoadingAiRefinement, setIsLoadingAiRefinement] = useState<boolean>(false);
  const [isDesignStageSaved, setIsDesignStageSaved] = useState<boolean>(false);

  // Automate Stage (Simulation & Packaging)
  const [testCasesWithSimulatedResults, setTestCasesWithSimulatedResults] = useState<TestCaseWithExecutionStatus[] | null>(null);
  const [isLoadingSimulation, setIsLoadingSimulation] = useState<boolean>(false);
  const [lastAutomationSettings, setLastAutomationSettings] = useState<LastAutomationSettings | null>(null);


  // Manual Execution Stage
  const [manualExecutionTestCases, setManualExecutionTestCases] = useState<TestCaseWithExecutionStatus[] | null>(null);
  const [isManualExecutionStageSaved, setIsManualExecutionStageSaved] = useState<boolean>(false);


  const handleTestAspectChange = useCallback((newAspect: TestAspect) => {
    setCurrentTestAspect(newAspect);
    setAiResponse(null); 
    setError(null);
    
    if (newAspect !== TestAspect.AUTOMATE_TEST_CASES) {
      // Clear last automation settings if navigating away from the automate stage
      // setLastAutomationSettings(null); // Keep it to show guidance if user navigates back
    }
    if (newAspect !== TestAspect.MANUAL_EXECUTION) {
      // setIsManualExecutionStageSaved(false); // Reset save state if leaving manual exec
    }


    const selectedOption = TEST_ASPECT_OPTIONS.find(opt => opt.value === newAspect);
    let inputTextForNewStage = stageInputs[newAspect] || '';

    // Logic for populating input/state for the new stage
    if (newAspect === TestAspect.DESIGN_TEST_CASES) {
      if (!inputTextForNewStage && stageOutputs[TestAspect.ANALYZE_AND_PLAN]) {
        inputTextForNewStage = stageOutputs[TestAspect.ANALYZE_AND_PLAN]!;
      }
      const savedDesignedTCMarkdown = stageOutputs[TestAspect.DESIGN_TEST_CASES];
      if (savedDesignedTCMarkdown) {
        const parsedTcs = parseMarkdownToTestCases(savedDesignedTCMarkdown);
        setDesignedTestCases(parsedTcs);
        setIsDesignStageSaved(true); 
      } else {
         setDesignedTestCases(null); 
         setIsDesignStageSaved(false);
         if(stageInputs[TestAspect.DESIGN_TEST_CASES]){ // Load unsaved edits
            setDesignedTestCases(parseMarkdownToTestCases(stageInputs[TestAspect.DESIGN_TEST_CASES]));
         }
      }
    } else if (newAspect === TestAspect.AUTOMATE_TEST_CASES) {
      const designedTCOutput = stageOutputs[TestAspect.DESIGN_TEST_CASES];
      // Keep designedTestCases in state for context, but don't re-parse here unless needed
      if (designedTCOutput && (!designedTestCases || convertTestCasesToMarkdown(designedTestCases) !== designedTCOutput)) {
          setDesignedTestCases(parseMarkdownToTestCases(designedTCOutput));
      }

      if (stageOutputs[TestAspect.AUTOMATE_TEST_CASES]) { // Load previously generated scripts
        setAiResponse(stageOutputs[TestAspect.AUTOMATE_TEST_CASES]);
      }
      // testCasesWithSimulatedResults and lastAutomationSettings are loaded if already present
    } else if (newAspect === TestAspect.MANUAL_EXECUTION) {
        const manualExecutionOutput = stageOutputs[TestAspect.MANUAL_EXECUTION];
        if (manualExecutionOutput) { // Load previously saved manual execution
            setManualExecutionTestCases(parseMarkdownToTestCases(manualExecutionOutput) as TestCaseWithExecutionStatus[]);
            setIsManualExecutionStageSaved(true);
        } else if (testCasesWithSimulatedResults && testCasesWithSimulatedResults.length > 0) { // Start with simulated results
            setManualExecutionTestCases(testCasesWithSimulatedResults);
            setIsManualExecutionStageSaved(false);
        } else if (stageOutputs[TestAspect.DESIGN_TEST_CASES]) { // Start with designed TCs
            const designed = parseMarkdownToTestCases(stageOutputs[TestAspect.DESIGN_TEST_CASES]);
            setManualExecutionTestCases(designed.map(tc => ({...tc, executionStatus: 'Not Run', executionNotes: ''})));
            setIsManualExecutionStageSaved(false);
        } else {
            setManualExecutionTestCases(null);
            setIsManualExecutionStageSaved(false);
        }
        inputTextForNewStage = selectedOption?.inputPlaceholder || ''; // Placeholder, as it's UI driven
    } else if (newAspect === TestAspect.GENERATE_TEST_REPORT) {
        if (stageOutputs[TestAspect.MANUAL_EXECUTION]) {
            inputTextForNewStage = stageOutputs[TestAspect.MANUAL_EXECUTION]!;
        } else if (stageOutputs[TestAspect.SIMULATE_TEST_EXECUTION]) {
            inputTextForNewStage = stageOutputs[TestAspect.SIMULATE_TEST_EXECUTION]!;
        } else if (stageOutputs[TestAspect.DESIGN_TEST_CASES]) {
            inputTextForNewStage = stageOutputs[TestAspect.DESIGN_TEST_CASES]!;
        } else {
            inputTextForNewStage = stageInputs[newAspect] || "No test case data available for reporting.";
        }
    } else if (selectedOption?.previousStageOutputAsInput && !Array.isArray(selectedOption.previousStageOutputAsInput) && stageOutputs[selectedOption.previousStageOutputAsInput]) {
      // Simple case: one previous stage
      inputTextForNewStage = stageOutputs[selectedOption.previousStageOutputAsInput]!;
    } else if (selectedOption?.previousStageOutputAsInput && Array.isArray(selectedOption.previousStageOutputAsInput)) {
      // Complex case: multiple potential previous stages - handled by specific if blocks above
    }
    
    setCurrentStageInputText(inputTextForNewStage);

    if(newAspect !== TestAspect.DESIGN_TEST_CASES && newAspect !== TestAspect.AUTOMATE_TEST_CASES && newAspect !== TestAspect.MANUAL_EXECUTION) {
        // Only clear designedTestCases if not relevant to current or next step
    }
    if (newAspect !== TestAspect.MANUAL_EXECUTION) {
        // setManualExecutionTestCases(null); // Clear if not in manual exec stage (unless we want to preserve edits)
    }

  }, [stageOutputs, stageInputs, testCasesWithSimulatedResults, currentTestAspect, designedTestCases]);

  useEffect(() => {
    // Initial population for the first stage
    if (!currentStageInputText && !stageInputs[currentTestAspect] && currentTestAspect === TEST_ASPECT_OPTIONS[0].value) {
       handleTestAspectChange(currentTestAspect); 
    }
  }, []); // Run once on mount

  const handleMainInputChange = useCallback((newText: string) => {
    setCurrentStageInputText(newText);
    setStageInputs(prev => ({ ...prev, [currentTestAspect]: newText }));
    if(currentTestAspect === TestAspect.DESIGN_TEST_CASES) {
        setIsDesignStageSaved(false); 
    }
    if(currentTestAspect === TestAspect.MANUAL_EXECUTION){
        setIsManualExecutionStageSaved(false);
    }
  }, [currentTestAspect]);

  const handleDesignedTestCasesChange = useCallback((updatedTestCases: TestCase[]) => {
    setDesignedTestCases(updatedTestCases);
    setIsDesignStageSaved(false); 
    const markdown = convertTestCasesToMarkdown(updatedTestCases);
    setCurrentStageInputText(markdown); 
    setStageInputs(prev => ({ ...prev, [TestAspect.DESIGN_TEST_CASES]: markdown }));
  }, []);

  const handleSaveDesignedTestCases = useCallback(() => {
    if (designedTestCases) {
      const markdownOutput = convertTestCasesToMarkdown(designedTestCases);
      setStageOutputs(prev => ({ ...prev, [TestAspect.DESIGN_TEST_CASES]: markdownOutput }));
      setAiResponse(markdownOutput); 
      setIsDesignStageSaved(true);
      setTestCasesWithSimulatedResults(null); 
      setManualExecutionTestCases(null); 
      setIsManualExecutionStageSaved(false);
      setStageOutputs(prev => { // Clear downstream outputs that depend on designed TCs
        const newOutputs = {...prev};
        delete newOutputs[TestAspect.SIMULATE_TEST_EXECUTION];
        delete newOutputs[TestAspect.MANUAL_EXECUTION];
        delete newOutputs[TestAspect.AUTOMATE_TEST_CASES]; // Also clear scripts if TCs change
        return newOutputs;
      });
      setLastAutomationSettings(null); // Clear automation settings as scripts are now invalid
      alert("Test Cases saved! This version will be used for subsequent stages. Any previous automation scripts, simulation, or manual execution results have been cleared.");
    }
  }, [designedTestCases]);

  const handleRefineTestCasesWithAI = useCallback(async (testCasesToRefine: TestCase[]) => {
    if (!testCasesToRefine || testCasesToRefine.length === 0) {
      alert("No test cases to refine.");
      return;
    }
    setIsLoadingAiRefinement(true);
    setError(null);
    try {
      const markdownInput = convertTestCasesToMarkdown(testCasesToRefine);
      const insights = await generateTestInsights(markdownInput, TestAspect.REFINE_TEST_CASES_AI);
      const refinedTestCases = parseMarkdownToTestCases(insights);
      setDesignedTestCases(refinedTestCases);
      setCurrentStageInputText(insights); 
      setStageInputs(prev => ({ ...prev, [TestAspect.DESIGN_TEST_CASES]: insights }));
      setIsDesignStageSaved(false); 
    } catch (e: any) { 
        setError(e.message || "An unexpected error occurred during AI refinement.");
    } finally {
      setIsLoadingAiRefinement(false);
    }
  }, []);

  const handleManualExecutionTestCasesChange = useCallback((updatedTestCases: TestCaseWithExecutionStatus[]) => {
    setManualExecutionTestCases(updatedTestCases);
    setIsManualExecutionStageSaved(false);
  }, []);

  const handleSaveManualExecutionResults = useCallback(() => {
    if (manualExecutionTestCases) {
        const markdownOutput = convertTestCasesToMarkdown(manualExecutionTestCases);
        setStageOutputs(prev => ({...prev, [TestAspect.MANUAL_EXECUTION]: markdownOutput}));
        setIsManualExecutionStageSaved(true);
        alert("Manual execution results saved! This version will be used for the 'Generate Test Report' stage.");
    }
  }, [manualExecutionTestCases]);


  const handleSimulateExecution = useCallback(async () => {
    const designedTCMarkdown = stageOutputs[TestAspect.DESIGN_TEST_CASES];
    if (!designedTCMarkdown) {
        alert("No saved test cases from 'Design' stage found to simulate. Please 'Save Designed Test Cases' first.");
        return;
    }
    setIsLoadingSimulation(true);
    setError(null);
    setTestCasesWithSimulatedResults(null); 
    try {
        const simulationResponseString = await generateTestInsights(designedTCMarkdown, TestAspect.SIMULATE_TEST_EXECUTION);
        let parsedSimulationResultsJson;
        try {
            const cleanedJsonString = simulationResponseString.replace(/^```json\s*|```\s*$/g, '').trim();
            parsedSimulationResultsJson = JSON.parse(cleanedJsonString);
        } catch (parseError) {
            console.error("Failed to parse simulation JSON response:", parseError, "\nRaw response:", simulationResponseString);
            throw new Error("AI returned simulation results in an unexpected format. Could not parse JSON.");
        }

        if (!Array.isArray(parsedSimulationResultsJson)) {
            throw new Error("AI simulation results are not in the expected array format.");
        }

        const originalDesignedTestCases = parseMarkdownToTestCases(designedTCMarkdown);
        const updatedTestCasesWithStatus: TestCaseWithExecutionStatus[] = originalDesignedTestCases.map(tc => {
            const result = parsedSimulationResultsJson.find((r: any) => r.testCaseId === tc.testCaseId);
            return {
                ...tc,
                executionStatus: result?.executionStatus || 'Skipped', 
                executionNotes: result?.executionNotes || (result?.executionStatus ? null : 'Not simulated or no data'),
            };
        });
        setTestCasesWithSimulatedResults(updatedTestCasesWithStatus);
        setStageOutputs(prev => ({...prev, [TestAspect.SIMULATE_TEST_EXECUTION]: convertTestCasesToMarkdown(updatedTestCasesWithStatus)}));
        // Clear manual execution if new simulation is run
        setManualExecutionTestCases(null);
        setIsManualExecutionStageSaved(false);
        setStageOutputs(prev => {
            const newOutputs = {...prev};
            delete newOutputs[TestAspect.MANUAL_EXECUTION];
            return newOutputs;
        });

    } catch (e: any) {
        setError(e.message || "An unexpected error occurred during test execution simulation.");
    } finally {
        setIsLoadingSimulation(false);
    }
}, [stageOutputs]);


  const handleSubmit = useCallback(async (
    mainInputFromForm: string, 
    aspect: TestAspect, 
    url?: string,
    automationTool?: AutomationTool,
    automationLanguage?: SeleniumLanguage | PlaywrightLanguage,
    isPlaywrightMCP?: boolean
  ) => {
    if (aspect === TestAspect.MANUAL_EXECUTION) { 
        return;
    }

    setIsLoading(true);
    setError(null);
    setAiResponse(null); 
    
    if (aspect === TestAspect.AUTOMATE_TEST_CASES) {
        setTestCasesWithSimulatedResults(null); 
        setManualExecutionTestCases(null);
        setIsManualExecutionStageSaved(false);
        setLastAutomationSettings(null); // Clear previous settings before new generation
        setStageOutputs(prev => {
            const newOutputs = {...prev};
            delete newOutputs[TestAspect.SIMULATE_TEST_EXECUTION];
            delete newOutputs[TestAspect.MANUAL_EXECUTION];
            return newOutputs;
        });
    }
    if (aspect === TestAspect.DESIGN_TEST_CASES) {
        setIsDesignStageSaved(false); 
        setDesignedTestCases(null); 
    }

    let finalMainInput = mainInputFromForm; 

    if (aspect === TestAspect.DESIGN_TEST_CASES) {
        finalMainInput = currentStageInputText; 
    } else if (aspect === TestAspect.AUTOMATE_TEST_CASES) {
        const designedTCOutput = stageOutputs[TestAspect.DESIGN_TEST_CASES];
        if (!designedTCOutput) {
            setError("Please complete and 'Save' the 'Design Test Cases' stage. Saved test cases are required for automation.");
            setIsLoading(false);
            return;
        }
        finalMainInput = designedTCOutput; 
    } else if (aspect === TestAspect.GENERATE_TEST_REPORT) {
        finalMainInput = stageOutputs[TestAspect.MANUAL_EXECUTION] || 
                         stageOutputs[TestAspect.SIMULATE_TEST_EXECUTION] || 
                         stageOutputs[TestAspect.DESIGN_TEST_CASES] || 
                         currentStageInputText || "No test case data for reporting.";
    }


    try {
      const insights = await generateTestInsights(finalMainInput, aspect, url, automationTool, automationLanguage, isPlaywrightMCP);
      setAiResponse(insights); 
      
      if (aspect === TestAspect.DESIGN_TEST_CASES) {
        const parsedTcs = parseMarkdownToTestCases(insights);
        setDesignedTestCases(parsedTcs);
        setCurrentStageInputText(insights); 
        setStageInputs(prev => ({...prev, [aspect]: insights})); 
      } else if (aspect === TestAspect.AUTOMATE_TEST_CASES && automationTool && automationLanguage) {
        setStageOutputs(prev => ({ ...prev, [aspect]: insights })); 
        setLastAutomationSettings({
            tool: automationTool,
            language: automationLanguage,
            isMCP: !!isPlaywrightMCP
        });
      } else if (aspect !== TestAspect.REFINE_TEST_CASES_AI && aspect !== TestAspect.SIMULATE_TEST_EXECUTION) { 
        setStageOutputs(prev => ({ ...prev, [aspect]: insights })); 
      }

    } catch (e: any) {
      setError(e.message || "An unexpected error occurred.");
    } finally {
      setIsLoading(false);
    }
  }, [currentStageInputText, stageOutputs]);

  return (
    <div className="min-h-screen bg-light-bg flex flex-col font-sans">
      <Header />
      <main className="flex-grow container mx-auto px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-10">
        <TestLifecycleStepper 
          onStepClick={handleTestAspectChange}
          currentAspect={currentTestAspect}
        /> 
        <div className="mt-6 lg:mt-8 grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
          <InputForm 
            onSubmit={handleSubmit} 
            isLoading={isLoading || isLoadingAiRefinement || isLoadingSimulation} 
            currentAspectValue={currentTestAspect}
            onAspectChange={handleTestAspectChange}
            currentStageInputText={currentStageInputText}
            onMainInputChange={handleMainInputChange}
          />
          <OutputDisplay 
            aiResponse={aiResponse} 
            isLoading={isLoading} 
            error={error}
            currentAspect={currentTestAspect}
            designedTestCases={designedTestCases} 
            onDesignedTestCasesChange={handleDesignedTestCasesChange}
            onSaveDesignedTestCases={handleSaveDesignedTestCases}
            isDesignStageSaved={isDesignStageSaved}
            isLoadingAiRefinement={isLoadingAiRefinement}
            onRefineTestCasesWithAI={handleRefineTestCasesWithAI}
            onSimulateExecution={handleSimulateExecution}
            isLoadingSimulation={isLoadingSimulation}
            testCasesWithSimulatedResults={testCasesWithSimulatedResults}
            savedDesignedTestCasesMarkdown={stageOutputs[TestAspect.DESIGN_TEST_CASES]}
            manualExecutionTestCases={manualExecutionTestCases}
            onManualExecutionTestCasesChange={handleManualExecutionTestCasesChange}
            onSaveManualExecutionResults={handleSaveManualExecutionResults}
            isManualExecutionStageSaved={isManualExecutionStageSaved}
            lastAutomationSettings={lastAutomationSettings}
          />
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default App;