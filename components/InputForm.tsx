
import React, { useState, useEffect } from 'react';
import { TestAspect, TestAspectOption, AutomationTool, SeleniumLanguage, PlaywrightLanguage } from '../types';
import { TEST_ASPECT_OPTIONS, DEFAULT_SELENIUM_LANGUAGE, DEFAULT_PLAYWRIGHT_LANGUAGE } from '../constants';

interface InputFormProps {
  onSubmit: (
    mainInput: string, 
    aspect: TestAspect, 
    url?: string, 
    automationTool?: AutomationTool, 
    automationLanguage?: SeleniumLanguage | PlaywrightLanguage,
    isPlaywrightMCP?: boolean
  ) => void;
  isLoading: boolean;
  currentAspectValue: TestAspect;
  onAspectChange: (newAspect: TestAspect) => void;
  currentStageInputText: string; 
  onMainInputChange: (newText: string) => void; 
}

const InputForm: React.FC<InputFormProps> = ({ 
    onSubmit, 
    isLoading, 
    currentAspectValue, 
    onAspectChange, 
    currentStageInputText,
    onMainInputChange
}) => {
  const [url, setUrl] = useState<string>('');
  const [selectedAutomationTool, setSelectedAutomationTool] = useState<AutomationTool>(AutomationTool.SELENIUM);
  const [selectedSeleniumLanguage, setSelectedSeleniumLanguage] = useState<SeleniumLanguage>(DEFAULT_SELENIUM_LANGUAGE);
  const [selectedPlaywrightLanguage, setSelectedPlaywrightLanguage] = useState<PlaywrightLanguage>(DEFAULT_PLAYWRIGHT_LANGUAGE);
  const [isPlaywrightMCP, setIsPlaywrightMCP] = useState<boolean>(false);

  const currentAspectOption = TEST_ASPECT_OPTIONS.find(opt => opt.value === currentAspectValue) || TEST_ASPECT_OPTIONS[0];

  useEffect(() => {
    if (!currentAspectOption.isWebsiteAnalysis) {
      setUrl('');
    }
    if (currentAspectValue !== TestAspect.AUTOMATE_TEST_CASES || selectedAutomationTool !== AutomationTool.PLAYWRIGHT) {
      setIsPlaywrightMCP(false);
    }
  }, [currentAspectValue, currentAspectOption.isWebsiteAnalysis, selectedAutomationTool]);


  const handleLocalAspectChange = (selectedValue: TestAspect) => {
    onAspectChange(selectedValue); 
    const newSelectedOption = TEST_ASPECT_OPTIONS.find(opt => opt.value === selectedValue);
    if (newSelectedOption && !newSelectedOption.isWebsiteAnalysis) {
      setUrl('');
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmedUrl = url.trim();
    
    const aspectToSubmit = currentAspectValue;
    const submittingOption = TEST_ASPECT_OPTIONS.find(opt => opt.value === aspectToSubmit) || TEST_ASPECT_OPTIONS[0];
    const mainInput = currentStageInputText.trim(); 

    // Manual execution stage doesn't submit for AI generation via this form.
    if (aspectToSubmit === TestAspect.MANUAL_EXECUTION) {
        alert("Manual execution is handled in the output panel. Click 'Save Manual Execution Results' there when done.");
        return;
    }

    if (submittingOption.isWebsiteAnalysis) { 
      if (!trimmedUrl) {
        alert("Please provide a website URL for analysis.");
        return;
      }
      if (!/^(https?:\/\/)/i.test(trimmedUrl)) {
        alert("Please enter a valid URL (e.g., http://example.com or https://example.com).");
        return;
      }
      onSubmit(mainInput, aspectToSubmit, trimmedUrl);
    } else if (aspectToSubmit === TestAspect.AUTOMATE_TEST_CASES) {
      const lang = selectedAutomationTool === AutomationTool.SELENIUM ? selectedSeleniumLanguage : selectedPlaywrightLanguage;
      onSubmit(currentStageInputText, aspectToSubmit, undefined, selectedAutomationTool, lang, isPlaywrightMCP);
    }
    else { 
      if (!mainInput && aspectToSubmit !== TestAspect.GENERATE_TEST_REPORT && aspectToSubmit !== TestAspect.DESIGN_TEST_CASES && !submittingOption.previousStageOutputAsInput ) {
         alert(`Please provide the required input for: "${submittingOption.label}"`);
         return;
      }
      onSubmit(mainInput, aspectToSubmit);
    }
  };
  
  const mainInputRequired = !currentAspectOption.isWebsiteAnalysis && 
                            currentAspectValue !== TestAspect.AUTOMATE_TEST_CASES && 
                            currentAspectValue !== TestAspect.MANUAL_EXECUTION &&
                            currentAspectValue !== TestAspect.GENERATE_TEST_REPORT &&
                            !(currentAspectValue === TestAspect.DESIGN_TEST_CASES && currentAspectOption.previousStageOutputAsInput);


  return (
    <div className="bg-card-bg shadow-xl rounded-lg p-6 sm:p-8">
      <h2 className="text-xl font-semibold text-dark-text mb-6 border-b pb-3">Define Input for: {currentAspectOption.label}</h2>
      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label htmlFor="testAspect" className="block text-sm font-medium text-slate-700 mb-1">
            Current Testing Stage:
          </label>
          <select
            id="testAspect"
            name="testAspect"
            className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-slate-300 focus:outline-none focus:ring-primary focus:border-primary sm:text-sm rounded-md appearance-none bg-white"
            value={currentAspectValue}
            onChange={(e) => handleLocalAspectChange(e.target.value as TestAspect)}
            disabled={isLoading}
            aria-label="Select current testing stage"
          >
            {TEST_ASPECT_OPTIONS.filter(opt => opt.value !== TestAspect.REFINE_TEST_CASES_AI && opt.value !== TestAspect.SIMULATE_TEST_EXECUTION).map((option: TestAspectOption) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {currentAspectOption.isWebsiteAnalysis && ( 
          <div>
            <label htmlFor="url" className="block text-sm font-medium text-slate-700 mb-1">
              Website URL: <span className="text-red-500">*</span>
            </label>
            <input
              type="url" id="url" name="url"
              className="mt-1 block w-full px-3 py-2 bg-white border border-slate-300 rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary sm:text-sm placeholder-slate-400"
              placeholder="https://example.com" value={url} onChange={(e) => setUrl(e.target.value)}
              disabled={isLoading} required={currentAspectOption.isWebsiteAnalysis} aria-required={currentAspectOption.isWebsiteAnalysis}
            />
          </div>
        )}

        {currentAspectValue === TestAspect.AUTOMATE_TEST_CASES && (
          <div className="space-y-4 p-4 border border-slate-200 rounded-md bg-slate-50">
            <h3 className="text-md font-medium text-slate-700">Automation Options:</h3>
            <div>
              <label htmlFor="automationTool" className="block text-sm font-medium text-slate-700 mb-1">Automation Tool:</label>
              <select
                id="automationTool"
                value={selectedAutomationTool}
                onChange={(e) => setSelectedAutomationTool(e.target.value as AutomationTool)}
                className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-slate-300 focus:outline-none focus:ring-primary focus:border-primary sm:text-sm rounded-md appearance-none bg-white"
                disabled={isLoading}
              >
                <option value={AutomationTool.SELENIUM}>Selenium</option>
                <option value={AutomationTool.PLAYWRIGHT}>Playwright</option>
              </select>
            </div>
            {selectedAutomationTool === AutomationTool.SELENIUM && (
              <div>
                <label htmlFor="seleniumLanguage" className="block text-sm font-medium text-slate-700 mb-1">Selenium Language:</label>
                <select
                  id="seleniumLanguage"
                  value={selectedSeleniumLanguage}
                  onChange={(e) => setSelectedSeleniumLanguage(e.target.value as SeleniumLanguage)}
                  className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-slate-300 focus:outline-none focus:ring-primary focus:border-primary sm:text-sm rounded-md appearance-none bg-white"
                  disabled={isLoading}
                >
                  <option value={SeleniumLanguage.PYTHON}>Python</option>
                  <option value={SeleniumLanguage.JAVA}>Java</option>
                  <option value={SeleniumLanguage.JAVASCRIPT}>JavaScript</option>
                </select>
              </div>
            )}
            {selectedAutomationTool === AutomationTool.PLAYWRIGHT && (
              <>
                <div>
                  <label htmlFor="playwrightLanguage" className="block text-sm font-medium text-slate-700 mb-1">Playwright Language:</label>
                  <select
                    id="playwrightLanguage"
                    value={selectedPlaywrightLanguage}
                    onChange={(e) => setSelectedPlaywrightLanguage(e.target.value as PlaywrightLanguage)}
                    className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-slate-300 focus:outline-none focus:ring-primary focus:border-primary sm:text-sm rounded-md appearance-none bg-white"
                    disabled={isLoading}
                  >
                    <option value={PlaywrightLanguage.TYPESCRIPT}>TypeScript</option>
                    <option value={PlaywrightLanguage.PYTHON}>Python</option>
                    <option value={PlaywrightLanguage.JAVASCRIPT}>JavaScript</option>
                  </select>
                </div>
                <div className="flex items-center mt-2">
                  <input
                    id="playwrightMCP"
                    type="checkbox"
                    checked={isPlaywrightMCP}
                    onChange={(e) => setIsPlaywrightMCP(e.target.checked)}
                    className="h-4 w-4 text-primary border-slate-300 rounded focus:ring-primary"
                    disabled={isLoading}
                  />
                  <label htmlFor="playwrightMCP" className="ml-2 block text-sm text-slate-700">
                    Consider Playwright MCP patterns
                  </label>
                </div>
              </>
            )}
             <p className="mt-2 text-xs text-slate-500">
                Test cases from the 'Design' stage will be used automatically if saved.
            </p>
          </div>
        )}
        
        {/* Main input area, hidden for AUTOMATE_TEST_CASES & MANUAL_EXECUTION as it's auto-populated or UI-driven */}
        {currentAspectValue !== TestAspect.AUTOMATE_TEST_CASES && currentAspectValue !== TestAspect.MANUAL_EXECUTION && (
          <div>
            <label htmlFor="mainInput" className="block text-sm font-medium text-slate-700 mb-1">
              {currentAspectOption.inputLabel}
              {mainInputRequired && !currentStageInputText && <span className="text-red-500">*</span>}
            </label>
            <textarea
              id="mainInput"
              name="mainInput"
              rows={currentAspectValue === TestAspect.DESIGN_TEST_CASES ? 8 : 10}
              className="mt-1 block w-full px-3 py-2 bg-white border border-slate-300 rounded-md shadow-sm focus:outline-none focus:ring-primary focus:border-primary sm:text-sm placeholder-slate-400"
              placeholder={currentAspectOption.inputPlaceholder}
              value={currentStageInputText} 
              onChange={(e) => onMainInputChange(e.target.value)} 
              disabled={isLoading}
              required={mainInputRequired && !currentStageInputText}
              aria-label={currentAspectOption.inputLabel}
              aria-required={mainInputRequired && !currentStageInputText}
            />
            <p className="mt-2 text-xs text-slate-500">
              {Array.isArray(currentAspectOption.previousStageOutputAsInput) 
                ? `Output from previous stages can be used as input here. This field may be auto-populated. Otherwise, you can paste, type, or modify content directly.`
                : currentAspectOption.previousStageOutputAsInput
                ? `Output from the '${TEST_ASPECT_OPTIONS.find(opt => opt.value === currentAspectOption.previousStageOutputAsInput)?.label}' stage can be used as input here. If this field is empty, that output will be used if available. Otherwise, you can paste, type, or modify content directly.`
                : "Provide as much detail as possible for better results."
              }
            </p>
          </div>
        )}
         {currentAspectValue === TestAspect.MANUAL_EXECUTION && (
            <div className="p-4 border border-slate-200 rounded-md bg-slate-50 text-sm text-slate-700">
                <p>{currentAspectOption.inputPlaceholder}</p>
                <p className="mt-2">Use the table in the output panel to update statuses and notes, then click "Save Manual Execution Results" there.</p>
            </div>
        )}


        <div>
          <button
            type="submit"
            className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary hover:bg-primary-hover focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={isLoading || currentAspectValue === TestAspect.MANUAL_EXECUTION} // Disable submit for manual execution stage
            aria-live="polite"
          >
            {isLoading ? `Generating for ${currentAspectOption.label}...` : 
             currentAspectValue === TestAspect.AUTOMATE_TEST_CASES ? 'Generate Automation Scripts' : 
             currentAspectValue === TestAspect.MANUAL_EXECUTION ? 'Update Statuses in Output Panel' :
             `Generate for ${currentAspectOption.label}`}
          </button>
        </div>
      </form>
    </div>
  );
};

export default InputForm;
