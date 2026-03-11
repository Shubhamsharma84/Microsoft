
import React, { useState, useEffect } from 'react';
import JSZip from 'jszip';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import LoadingSpinner from './LoadingSpinner';
import TestCaseTable from './TestCaseTable';
import ManualExecutionTable from './ManualExecutionTable'; 
import { TestAspect, TestCase, TestCaseWithExecutionStatus, LastAutomationSettings, AutomationTool, PlaywrightLanguage, SeleniumLanguage } from '../types';
import { convertTestCasesToMarkdown } from '../utils/testCaseParser';

interface OutputDisplayProps {
  aiResponse: string | null;
  isLoading: boolean;
  error: string | null;
  currentAspect: TestAspect;
  
  // Design Stage
  designedTestCases: TestCase[] | null;
  onDesignedTestCasesChange: (updatedTestCases: TestCase[]) => void;
  onSaveDesignedTestCases: () => void;
  isDesignStageSaved: boolean;
  isLoadingAiRefinement: boolean;
  onRefineTestCasesWithAI: (testCasesToRefine: TestCase[]) => void;
  
  // Automate Stage (Simulation & Packaging)
  onSimulateExecution: () => void;
  isLoadingSimulation: boolean;
  testCasesWithSimulatedResults: TestCaseWithExecutionStatus[] | null;
  savedDesignedTestCasesMarkdown?: string; 
  lastAutomationSettings: LastAutomationSettings | null;
  
  // Manual Execution Stage
  manualExecutionTestCases: TestCaseWithExecutionStatus[] | null;
  onManualExecutionTestCasesChange: (updatedTestCases: TestCaseWithExecutionStatus[]) => void;
  onSaveManualExecutionResults: () => void;
  isManualExecutionStageSaved: boolean;
}

const OutputDisplay: React.FC<OutputDisplayProps> = ({ 
  aiResponse, 
  isLoading, 
  error,
  currentAspect,
  designedTestCases,
  onDesignedTestCasesChange,
  onSaveDesignedTestCases,
  isDesignStageSaved,
  isLoadingAiRefinement,
  onRefineTestCasesWithAI,
  onSimulateExecution,
  isLoadingSimulation,
  testCasesWithSimulatedResults,
  savedDesignedTestCasesMarkdown,
  lastAutomationSettings,
  manualExecutionTestCases,
  onManualExecutionTestCasesChange,
  onSaveManualExecutionResults,
  isManualExecutionStageSaved
}) => {
  const [copyButtonText, setCopyButtonText] = useState('Copy Output');
  const [downloadButtonText, setDownloadButtonText] = useState('Download as CSV/Text');

  const currentDisplayableContent = 
    currentAspect === TestAspect.DESIGN_TEST_CASES && designedTestCases 
      ? convertTestCasesToMarkdown(designedTestCases)
    : currentAspect === TestAspect.MANUAL_EXECUTION && manualExecutionTestCases
      ? convertTestCasesToMarkdown(manualExecutionTestCases)
    : currentAspect === TestAspect.AUTOMATE_TEST_CASES && aiResponse 
      ? aiResponse 
    : aiResponse; 

  useEffect(() => {
    setCopyButtonText(currentAspect === TestAspect.AUTOMATE_TEST_CASES ? 'Copy Script' : 'Copy Markdown');
    setDownloadButtonText(
        currentAspect === TestAspect.AUTOMATE_TEST_CASES ? 'Download Script (.txt)' : 
        (currentAspect === TestAspect.DESIGN_TEST_CASES || currentAspect === TestAspect.MANUAL_EXECUTION) ? 'Download TCs as CSV' :
        'Download as CSV/Text'
    );
  }, [currentDisplayableContent, currentAspect]);
  
  const handleCopy = () => {
    if (currentDisplayableContent) {
      navigator.clipboard.writeText(currentDisplayableContent)
        .then(() => {
          setCopyButtonText('Copied!');
          setTimeout(() => setCopyButtonText(currentAspect === TestAspect.AUTOMATE_TEST_CASES ? 'Copy Script' : 'Copy Markdown'), 2000);
        })
        .catch(err => {
          console.error('Failed to copy text: ', err);
          alert('Failed to copy text. Please try again or copy manually.');
        });
    }
  };

  const escapeCsvCell = (cellData: string | undefined | null): string => {
    if (cellData === null || cellData === undefined) return '';
    let cell = String(cellData);
    cell = cell.replace(/\n|<br\s*\/?>/gi, ' '); 
    if (cell.includes(',') || cell.includes('"') || cell.includes("'")) {
        cell = cell.replace(/"/g, '""');
        return `"${cell}"`;
    }
    return cell;
  };

  const testCasesToCsv = (tcArray: (TestCase | TestCaseWithExecutionStatus)[]): string | null => {
    if (!tcArray || tcArray.length === 0) return null;
    
    const hasExecutionData = tcArray.some(tc => 'executionStatus' in tc && (tc as TestCaseWithExecutionStatus).executionStatus !== undefined);
    const baseHeaders = ['Test Case ID', 'Feature/User Story', 'Description', 'Priority', 'Preconditions', 'Steps to Reproduce', 'Expected Results'];
    const executionHeaders = ['Execution Status', 'Execution Notes']; 
    const headers = hasExecutionData ? [...baseHeaders, ...executionHeaders] : baseHeaders;

    const csvRows = [
      headers.join(','),
      ...tcArray.map(tc => {
        const row = [
          escapeCsvCell(tc.testCaseId),
          escapeCsvCell(tc.featureUserStory),
          escapeCsvCell(tc.description),
          escapeCsvCell(tc.priority),
          escapeCsvCell(tc.preconditions),
          escapeCsvCell(tc.stepsToReproduce),
          escapeCsvCell(tc.expectedResults),
        ];
        if (hasExecutionData) {
          const tcWithStatus = tc as TestCaseWithExecutionStatus;
          row.push(escapeCsvCell(tcWithStatus.executionStatus || ''));
          row.push(escapeCsvCell(tcWithStatus.executionNotes || '')); 
        }
        return row.join(',');
      })
    ];
    return csvRows.join('\n');
  };
  
  const genericMarkdownTableToCsv = (markdown: string): string | null => {
    const lines = markdown.split('\n');
    let header: string[] = [];
    const dataRows: string[][] = [];
    let inTableParsing = false;
    let headerProcessed = false;

    for (const line of lines) {
        const trimmedLine = line.trim();
        if (trimmedLine.startsWith('|') && trimmedLine.endsWith('|')) {
            const cells = trimmedLine.slice(1, -1).split('|').map(cell => cell.trim());
            if (trimmedLine.includes('---') && cells.every(c => c.replace(/-/g, '').length === 0)) { 
                if (header.length > 0 && !headerProcessed) { 
                    inTableParsing = true; 
                    headerProcessed = true;
                }
                continue;
            }
            if (!headerProcessed && cells.some(cell => cell.length > 0)) { 
                header = cells;
            } else if (inTableParsing && cells.length > 0) { 
                dataRows.push(cells);
            }
        } else { 
            if (inTableParsing) break; 
            if (!headerProcessed) {
                header = [];
            }
        }
    }
    if (header.length === 0 || dataRows.length === 0) return null;
    const csvHeader = header.map(escapeCsvCell).join(',');
    const csvDataRows = dataRows.map(row => 
        header.map((_, idx) => escapeCsvCell(row[idx] || '')).join(',')
    );
    return [csvHeader, ...csvDataRows].join('\n');
  };

  const handleDownload = () => {
    let dataToDownload: string | null = null;
    let filename = 'ai_test_insights.csv';
    let mimeType = 'text/csv;charset=utf-8;';

    if (currentAspect === TestAspect.AUTOMATE_TEST_CASES && aiResponse) {
        dataToDownload = aiResponse; 
        filename = 'automation_script.txt';
        mimeType = 'text/plain;charset=utf-8;';
    } else if (currentAspect === TestAspect.DESIGN_TEST_CASES && designedTestCases) {
        dataToDownload = testCasesToCsv(designedTestCases);
        filename = 'designed_test_cases.csv';
    } else if (currentAspect === TestAspect.MANUAL_EXECUTION && manualExecutionTestCases) {
        dataToDownload = testCasesToCsv(manualExecutionTestCases);
        filename = 'manual_execution_results.csv';
    } else if (aiResponse) { 
        dataToDownload = genericMarkdownTableToCsv(aiResponse);
        if (!dataToDownload) { 
            dataToDownload = aiResponse;
            filename = 'ai_insights.txt';
            mimeType = 'text/plain;charset=utf-8;';
        }
    }

    if (dataToDownload) {
      setDownloadButtonText('Processing...');
      try {
        const blob = new Blob([dataToDownload], { type: mimeType });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', filename);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        setDownloadButtonText('Downloaded!');
      } catch (e) {
        console.error("Error generating download: ", e);
        alert("Failed to generate file for download.");
      }
    } else {
      alert("No content available to download or could not parse table structure for CSV.");
    }
    setTimeout(() => setDownloadButtonText(
        currentAspect === TestAspect.AUTOMATE_TEST_CASES ? 'Download Script (.txt)' : 
        (currentAspect === TestAspect.DESIGN_TEST_CASES || currentAspect === TestAspect.MANUAL_EXECUTION) ? 'Download TCs as CSV' :
        'Download as CSV/Text'
    ), 3000);
  };
  
  const getScriptFileName = (language: SeleniumLanguage | PlaywrightLanguage, tool: AutomationTool): string => {
    switch (language) {
      case SeleniumLanguage.PYTHON:
      case PlaywrightLanguage.PYTHON:
        return 'test_suite.py';
      case SeleniumLanguage.JAVA:
        return 'TestSuite.java';
      case SeleniumLanguage.JAVASCRIPT:
        return tool === AutomationTool.PLAYWRIGHT ? 'test_suite.spec.js' : 'test_suite.js';
      case PlaywrightLanguage.TYPESCRIPT:
        return 'test_suite.spec.ts';
      default:
        return 'script.txt';
    }
  };

  const getRunInstructions = (settings: LastAutomationSettings): string => {
    const { tool, language, isMCP } = settings;
    let instructions = `# Automated Test Suite\n\n`;
    instructions += `This package contains an automated test suite generated by AI for **${tool}** using **${language}**.\n\n`;
    
    instructions += `## Package Contents\n\n`;
    instructions += `- \`${getScriptFileName(language, tool)}\`: The generated automation script.\n`;
    instructions += `- \`test_cases.md\`: The original test cases used to generate this script.\n`;
    const depFile = getDependencyFileContent(settings);
    if (depFile) {
        instructions += `- \`${depFile.filename}\`: Dependency configuration file.\n`;
    }
    instructions += `- \`README.md\`: This instruction file.\n\n`;

    instructions += `## Setup Instructions\n\n`;

    if (language === SeleniumLanguage.PYTHON || language === PlaywrightLanguage.PYTHON) {
        instructions += `1.  **Ensure Python is installed.** (https://www.python.org/downloads/)\n`;
        instructions += `2.  **Create a virtual environment (recommended):**\n    \`\`\`bash\n    python -m venv venv\n    source venv/bin/activate  # Linux/macOS\n    venv\\Scripts\\activate     # Windows\n    \`\`\`\n`;
        instructions += `3.  **Install dependencies:**\n    \`\`\`bash\n    pip install -r requirements.txt\n    \`\`\`\n`;
        if (tool === AutomationTool.PLAYWRIGHT) {
            instructions += `4.  **Install Playwright browsers:**\n    \`\`\`bash\n    playwright install\n    \`\`\`\n`;
        } else { // Selenium
            instructions += `4.  **Download WebDriver:** Ensure you have the correct WebDriver for your browser (e.g., ChromeDriver for Chrome) and it's in your system's PATH or specified in the script.\n`;
        }
    } else if (language === SeleniumLanguage.JAVASCRIPT || language === PlaywrightLanguage.JAVASCRIPT || language === PlaywrightLanguage.TYPESCRIPT) {
        instructions += `1.  **Ensure Node.js and npm are installed.** (https://nodejs.org/)\n`;
        instructions += `2.  **Navigate to the script's directory and install dependencies:**\n    \`\`\`bash\n    npm install\n    \`\`\`\n`;
        if (tool === AutomationTool.PLAYWRIGHT && language === PlaywrightLanguage.TYPESCRIPT) {
             instructions += `3.  **Compile TypeScript (if needed):** \`npx tsc ${getScriptFileName(language,tool)}\`\n`;
        }
        if (tool === AutomationTool.PLAYWRIGHT) {
             instructions += `${language === PlaywrightLanguage.TYPESCRIPT ? '4':'3'}.  **Install Playwright browsers:**\n    \`\`\`bash\n    npx playwright install\n    \`\`\`\n`;
        }
    } else if (language === SeleniumLanguage.JAVA) {
        instructions += `1.  **Ensure JDK and Maven/Gradle are installed.**\n`;
        instructions += `2.  **Project Setup:** This script is a standalone file. To run it properly:\n`;
        instructions += `    - Create a Maven or Gradle project.\n`;
        instructions += `    - Add Selenium Java dependency to your \`pom.xml\` or \`build.gradle\`.\n`;
        instructions += `    - Place \`${getScriptFileName(language, tool)}\` in your source folder.\n`;
    }

    instructions += `\n## Running the Tests\n\n`;
    const scriptFile = getScriptFileName(language, tool);
    instructions += `To execute the tests, use the following command:\n\n`;
    instructions += `\`\`\`bash\n`;
    if (tool === AutomationTool.PLAYWRIGHT) {
        instructions += `npx playwright test ${scriptFile}`;
    } else { // Selenium
        if (language === SeleniumLanguage.PYTHON) instructions += `python ${scriptFile}`;
        else if (language === SeleniumLanguage.JAVASCRIPT) instructions += `node ${scriptFile}`;
        else if (language === SeleniumLanguage.JAVA) instructions += `mvn test  # Assuming standard Maven setup`;
    }
    instructions += `\n\`\`\`\n`;

    if (isMCP && tool === AutomationTool.PLAYWRIGHT) {
        instructions += `\n## Playwright MCP Considerations\n\n`;
        instructions += `- This script includes patterns for Mock Control Panel integration.\n`;
        instructions += `- Check the script comments for \`page.route\` or environment variable configurations to manage your mock data.\n`;
    }
    
    instructions += `\n---\n*Generated by AI Test Engineer Assistant*`;
    return instructions;
  };

  const getDependencyFileContent = (settings: LastAutomationSettings): { filename: string, content: string } | null => {
    const { tool, language } = settings;
    if (language === PlaywrightLanguage.PYTHON || language === SeleniumLanguage.PYTHON) {
        return { filename: 'requirements.txt', content: tool === AutomationTool.PLAYWRIGHT ? 'playwright\n# pytest (optional, for test structure)\n# pytest-playwright (optional)' : 'selenium' };
    }
    if (language === PlaywrightLanguage.JAVASCRIPT || language === PlaywrightLanguage.TYPESCRIPT || language === SeleniumLanguage.JAVASCRIPT) {
        const deps = tool === AutomationTool.PLAYWRIGHT 
            ? { "@playwright/test": "^1.x.x" } 
            : { "selenium-webdriver": "^4.x.x" };
        const content = JSON.stringify({
            name: "ai_generated_test_suite",
            version: "1.0.0",
            description: `Automated test suite generated by AI for ${tool} with ${language}`,
            main: getScriptFileName(language, tool),
            scripts: {
                test: tool === AutomationTool.PLAYWRIGHT ? `npx playwright test ${getScriptFileName(language,tool)}` : `node ${getScriptFileName(language,tool)}`
            },
            devDependencies: deps,
            dependencies: {}
        }, null, 2);
        return { filename: 'package.json', content };
    }
    return null;
  };

  const handleDownloadPackage = async () => {
    if (!aiResponse || !lastAutomationSettings || !savedDesignedTestCasesMarkdown) {
      alert("Script, automation settings, or saved test cases not available for packaging.");
      return;
    }
    const zip = new JSZip();
    const scriptFileName = getScriptFileName(lastAutomationSettings.language, lastAutomationSettings.tool);
    zip.file(scriptFileName, aiResponse);
    zip.file("test_cases.md", savedDesignedTestCasesMarkdown);
    
    const runInstructions = getRunInstructions(lastAutomationSettings);
    zip.file("README.md", runInstructions);

    const depFile = getDependencyFileContent(lastAutomationSettings);
    if (depFile) {
        zip.file(depFile.filename, depFile.content);
    }

    try {
        const content = await zip.generateAsync({ type: "blob" });
        const link = document.createElement('a');
        const url = URL.createObjectURL(content);
        link.setAttribute('href', url);
        link.setAttribute('download', 'test_automation_package.zip');
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    } catch (e) {
        console.error("Error generating zip package: ", e);
        alert("Failed to generate zip package.");
    }
  };

  const renderExecutionGuidance = () => {
    if (!lastAutomationSettings) return null;
    const { tool, language, isMCP } = lastAutomationSettings;
    let guidance = `### Next Steps: Running Your ${tool} Script (${language})\n\n`;
    guidance += `**1. Environment Setup:**\n`;

    if (language === SeleniumLanguage.PYTHON || language === PlaywrightLanguage.PYTHON) {
        guidance += `   - Ensure Python is installed.\n`;
        guidance += `   - Create a virtual environment and activate it.\n`;
        guidance += `   - Install dependencies: \`pip install ${tool.toLowerCase()}${tool === AutomationTool.PLAYWRIGHT ? ' pytest pytest-playwright' : ''}\` (or use the provided requirements.txt in the downloaded package).\n`;
        if (tool === AutomationTool.PLAYWRIGHT) guidance += `   - Install Playwright browsers: \`playwright install\`.\n`;
        else guidance += `   - Ensure WebDriver for your browser is in PATH or specified in script.\n`;
    } else if (language === SeleniumLanguage.JAVASCRIPT || language === PlaywrightLanguage.JAVASCRIPT || language === PlaywrightLanguage.TYPESCRIPT) {
        guidance += `   - Ensure Node.js & npm are installed.\n`;
        guidance += `   - Install dependencies: \`npm install ${tool === AutomationTool.PLAYWRIGHT ? '@playwright/test' : 'selenium-webdriver'}\` (or use the provided package.json).\n`;
        if (tool === AutomationTool.PLAYWRIGHT) guidance += `   - Install Playwright browsers: \`npx playwright install\`.\n`;
        if (language === PlaywrightLanguage.TYPESCRIPT) guidance += `   - If not using Playwright Test runner directly, compile with \`npx tsc\`.\n`;
    } else if (language === SeleniumLanguage.JAVA) {
        guidance += `   - Ensure JDK & Maven/Gradle are installed.\n`;
        guidance += `   - Set up a Java project and add Selenium dependency.\n`;
        guidance += `   - Ensure WebDriver for your browser is configured.\n`;
    }

    guidance += `\n**2. Save the Script:**\n`;
    guidance += `   - Save the generated script above as \`${getScriptFileName(language, tool)}\`.\n`;
    
    guidance += `\n**3. Run the Script:**\n`;
    const scriptFile = getScriptFileName(language, tool);
    if (tool === AutomationTool.PLAYWRIGHT) guidance += `   - Command: \`npx playwright test ${scriptFile}\`\n`;
    else if (language === SeleniumLanguage.PYTHON) guidance += `   - Command: \`python ${scriptFile}\`\n`;
    else if (language === SeleniumLanguage.JAVASCRIPT) guidance += `   - Command: \`node ${scriptFile}\`\n`;
    else if (language === SeleniumLanguage.JAVA) guidance += `   - Compile and run via your IDE or build tool (e.g., \`mvn test\`).\n`;

    if (isMCP && tool === AutomationTool.PLAYWRIGHT) {
        guidance += `\n**Playwright MCP Notes:**\n`;
        guidance += `   - Configure mock API responses or environment variables as needed (see script comments).\n`;
    }
     return <div className="prose prose-sm max-w-none mt-4 p-3 bg-slate-50 rounded" dangerouslySetInnerHTML={{ __html: guidance.replace(/\n/g, '<br />') }} />;
  };


  const renderMainContent = () => {
    const isManualMode = currentAspect === TestAspect.MANUAL_EXECUTION;
    if (isLoading && !isManualMode) { 
      return (
        <div className="min-h-[200px] flex items-center justify-center">
          <LoadingSpinner />
        </div>
      );
    }
    if (error) {
      return (
        <div className="bg-red-50 border-l-4 border-red-400 p-4 rounded-md">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-red-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-13a1 1 0 10-2 0v4a1 1 0 102 0V5zm-1 9a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-red-700">Error Encountered</p>
              <p className="text-sm text-red-600 whitespace-pre-wrap">{error}</p>
            </div>
          </div>
        </div>
      );
    }

    if (currentAspect === TestAspect.DESIGN_TEST_CASES && designedTestCases) {
      return (
        <div className="space-y-6">
          <TestCaseTable 
            testCases={designedTestCases}
            onTestCasesChange={onDesignedTestCasesChange}
            isLoadingAiRefinement={isLoadingAiRefinement}
            onRefineWithAi={onRefineTestCasesWithAI}
          />
          {designedTestCases.length === 0 && aiResponse && (
            <div className="mt-4 p-4 bg-slate-50 rounded-md border border-slate-200">
              <h3 className="text-sm font-semibold text-slate-700 mb-2">AI Response (No table found):</h3>
              <div 
                className="prose prose-sm max-w-none break-words" 
                dangerouslySetInnerHTML={{ __html: aiResponse.replace(/(?:\r\n|\r|\n)/g, '<br />') }} 
              />
            </div>
          )}
        </div>
      );
    }

    if (currentAspect === TestAspect.MANUAL_EXECUTION) {
        return (
            <ManualExecutionTable
                testCases={manualExecutionTestCases || []}
                onTestCasesChange={onManualExecutionTestCasesChange}
                isLoading={isLoading} 
            />
        );
    }
    
    if (aiResponse) {
      if (currentAspect === TestAspect.AUTOMATE_TEST_CASES) {
        return (
          <>
            {savedDesignedTestCasesMarkdown && (
                <div className="mb-4 p-3 bg-slate-50 rounded border border-slate-200 max-h-[20vh] overflow-y-auto">
                    <h4 className="text-sm font-semibold text-slate-700 mb-1">Based on Test Cases:</h4>
                    <div className="prose prose-xs max-w-none">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{savedDesignedTestCasesMarkdown}</ReactMarkdown>
                    </div>
                </div>
            )}
            <pre className="bg-slate-800 text-slate-100 p-4 rounded-md overflow-x-auto text-sm max-h-[40vh]">
              <code>{aiResponse}</code>
            </pre>
            {renderExecutionGuidance()}
          </>
        );
      }
      return (
        <div className="prose prose-sm sm:prose max-w-none break-words max-h-[60vh] overflow-y-auto">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{aiResponse}</ReactMarkdown>
        </div>
      );
    }

    return (
      <div className="min-h-[200px] flex items-center justify-center">
        <p className="text-slate-500">
            Insights will appear here once generated.
        </p>
      </div>
    );
  };
  
  const showActionButtons = !isLoading && !error && 
                           (currentDisplayableContent || 
                           (currentAspect === TestAspect.DESIGN_TEST_CASES && designedTestCases && designedTestCases.length > 0) ||
                           (currentAspect === TestAspect.MANUAL_EXECUTION && manualExecutionTestCases && manualExecutionTestCases.length > 0) ||
                           (currentAspect === TestAspect.AUTOMATE_TEST_CASES && aiResponse && lastAutomationSettings)
                           );


  return (
    <div className="bg-card-bg shadow-xl rounded-lg flex flex-col">
      <div className="p-6 sm:p-8 flex-grow">
        <h2 className="text-xl font-semibold text-dark-text mb-4 border-b pb-3">
            {currentAspect === TestAspect.DESIGN_TEST_CASES && designedTestCases ? 'Interactive Test Case Design' : 
             currentAspect === TestAspect.MANUAL_EXECUTION ? 'Manual Test Execution Log' :
             currentAspect === TestAspect.AUTOMATE_TEST_CASES ? 'Generated Automation Script & Execution Prep' : 
             'AI Generated Insights'}
        </h2>
        {renderMainContent()}
      </div>
      
      {currentAspect === TestAspect.AUTOMATE_TEST_CASES && aiResponse && (
        <div className="p-4 sm:p-6 border-t border-slate-200 bg-slate-100">
          <button
            onClick={onSimulateExecution}
            disabled={isLoadingSimulation || !savedDesignedTestCasesMarkdown}
            className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-secondary hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-secondary disabled:opacity-50 disabled:cursor-not-allowed" 
            title={!savedDesignedTestCasesMarkdown ? "Save test cases in 'Design' stage first to enable simulation." : "Simulate execution of designed test cases"}
          >
            {isLoadingSimulation ? 'Simulating...' : 'Simulate Test Execution (AI)'}
          </button>
          {!savedDesignedTestCasesMarkdown && <p className="text-xs text-red-500 mt-1 text-center">Save test cases in 'Design' stage to enable simulation.</p>}
          
          {isLoadingSimulation && !testCasesWithSimulatedResults && (
            <div className="flex justify-center items-center my-4">
                 <svg className="animate-spin h-5 w-5 text-secondary mr-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <p className="text-sm text-slate-600">Simulating execution, please wait...</p>
            </div>
          )}

          {testCasesWithSimulatedResults && testCasesWithSimulatedResults.length > 0 && (
            <div className="mt-4">
              <h3 className="text-md font-semibold text-dark-text mb-2">AI Simulated Execution Results:</h3>
              <div className="prose prose-sm sm:prose max-w-none break-words bg-white p-3 rounded shadow max-h-[30vh] overflow-y-auto">
                 <ReactMarkdown remarkPlugins={[remarkGfm]}>{convertTestCasesToMarkdown(testCasesWithSimulatedResults)}</ReactMarkdown>
              </div>
              <p className="text-xs text-slate-500 mt-2">
                These simulated results can be used for the 'Generate Test Report' stage, or as a starting point for 'Manual Test Execution'.
              </p>
            </div>
          )}
        </div>
      )}

      {showActionButtons && (
        <div className="p-4 sm:p-6 border-t border-slate-200 bg-slate-50 rounded-b-lg">
          <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-3">
            {currentAspect === TestAspect.DESIGN_TEST_CASES && designedTestCases && (
                 <button
                  onClick={onSaveDesignedTestCases}
                  disabled={isLoadingAiRefinement || isDesignStageSaved}
                  className="flex-1 py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary hover:bg-primary-hover focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isDesignStageSaved ? 'Test Cases Saved' : 'Save Designed Test Cases'}
                 </button>
            )}
            {currentAspect === TestAspect.MANUAL_EXECUTION && manualExecutionTestCases && (
                 <button
                  onClick={onSaveManualExecutionResults}
                  disabled={isManualExecutionStageSaved || isLoading} 
                  className="flex-1 py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary hover:bg-primary-hover focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isManualExecutionStageSaved ? 'Execution Results Saved' : 'Save Manual Execution Results'}
                 </button>
            )}
            {currentAspect === TestAspect.AUTOMATE_TEST_CASES && aiResponse && lastAutomationSettings && savedDesignedTestCasesMarkdown && (
                 <button
                  onClick={handleDownloadPackage}
                  className="flex-1 py-2 px-4 border border-green-600 text-green-700 rounded-md shadow-sm text-sm font-medium hover:bg-green-600 hover:text-white focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-green-600 transition-colors duration-150 disabled:opacity-50 flex items-center justify-center"
                >
                  <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path>
                  </svg>
                  Download Execution Package (.zip)
                 </button>
            )}
            <button
              onClick={handleCopy}
              className="flex-1 py-2 px-4 border border-primary text-primary rounded-md shadow-sm text-sm font-medium hover:bg-primary hover:text-white focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-primary transition-colors duration-150 disabled:opacity-50"
              disabled={!currentDisplayableContent}
            >
              {copyButtonText}
            </button>
            <button
              onClick={handleDownload}
              className="flex-1 py-2 px-4 border border-primary text-primary rounded-md shadow-sm text-sm font-medium hover:bg-primary hover:text-white focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-primary transition-colors duration-150 disabled:opacity-50"
              disabled={!currentDisplayableContent}
            >
              {downloadButtonText}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default OutputDisplay;
