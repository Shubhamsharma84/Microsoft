
import { TestCase, TestCaseWithExecutionStatus, ExecutionStatus } from '../types';

// Basic UUID generator (for client-side only, not cryptographically secure)
export const generateUUID = (): string => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
};

const escapeMarkdownTableValue = (value: string | undefined | null): string => {
  if (value === null || value === undefined) return '';
  return String(value).replace(/\|/g, '\\|').replace(/\n/g, '<br />');
};

export const parseMarkdownToTestCases = (markdown: string): (TestCase | TestCaseWithExecutionStatus)[] => {
  if (!markdown || typeof markdown !== 'string') return [];
  const testCases: (TestCase | TestCaseWithExecutionStatus)[] = [];
  const lines = markdown.split('\n');
  
  let header: string[] = [];
  let headerProcessed = false;
  
  const columnMap: { [key: string]: keyof (TestCase & TestCaseWithExecutionStatus) } = {
    'test case id': 'testCaseId', 'tc id': 'testCaseId', 'id': 'testCaseId',
    'feature/user story': 'featureUserStory', 'feature': 'featureUserStory', 'user story': 'featureUserStory',
    'description': 'description',
    'priority': 'priority',
    'preconditions': 'preconditions', 'precondition': 'preconditions',
    'steps to reproduce': 'stepsToReproduce', 'steps': 'stepsToReproduce', 'test steps': 'stepsToReproduce',
    'expected results': 'expectedResults', 'expected result': 'expectedResults',
    'execution status': 'executionStatus', 'status': 'executionStatus',
    'execution notes': 'executionNotes', 'actual result / notes': 'executionNotes', 'failure reason': 'executionNotes', 'notes': 'executionNotes'
  };
  
  const allKnownKeys: (keyof (TestCase & TestCaseWithExecutionStatus))[] = [
    'internalId', 'testCaseId', 'featureUserStory', 'description', 'priority', 
    'preconditions', 'stepsToReproduce', 'expectedResults', 'executionStatus', 'executionNotes'
  ];

  for (const line of lines) {
    let trimmedLine = line.trim();
    
    // Support tables with or without leading/trailing pipes
    const hasLeadingPipe = trimmedLine.startsWith('|');
    const hasTrailingPipe = trimmedLine.endsWith('|');
    
    if (!trimmedLine.includes('|')) continue;

    // Extract cells, handling potential leading/trailing pipes
    let content = trimmedLine;
    if (hasLeadingPipe) content = content.slice(1);
    if (hasTrailingPipe) content = content.slice(0, -1);
    
    const cells = content.split('|').map(cell => cell.trim());

    if (!headerProcessed && cells.some(cell => cell && !cell.includes('---'))) {
      const potentialHeader = cells.map(h => h.toLowerCase());
      // Check if any of our known column names are in this row
      if (Object.keys(columnMap).some(key => potentialHeader.some(h => h.includes(key)))) {
        header = potentialHeader;
      }
    } else if (trimmedLine.includes('---') && header.length > 0 && !headerProcessed) {
      if (cells.every(cell => cell.replace(/-/g, '').trim().length === 0)) {
         headerProcessed = true;
      }
    } else if (headerProcessed && header.length > 0 && cells.length > 0) {
      const tc: Partial<TestCaseWithExecutionStatus> & { internalId: string } = { internalId: generateUUID() };
      let hasContent = false;

      header.forEach((h, index) => {
        // Find the best matching column key for this header cell
        const headerText = h.toLowerCase();
        let columnKey: keyof (TestCase & TestCaseWithExecutionStatus) | undefined;
        
        for (const [key, value] of Object.entries(columnMap)) {
            if (headerText.includes(key)) {
                columnKey = value;
                break;
            }
        }

        if (columnKey && cells[index] !== undefined) {
          let cellValue = cells[index].replace(/<br\s*\/?>/gi, '\n').replace(/\\\|/g, '|');
          if (columnKey === 'executionStatus') {
            (tc as any)[columnKey] = cellValue as ExecutionStatus || 'Not Run';
          } else {
            (tc as any)[columnKey] = cellValue;
          }
          if (cellValue.trim() !== '') hasContent = true;
        }
      });
      
      allKnownKeys.forEach(key => {
        if (!(key in tc)) {
          if (key === 'executionStatus') (tc as any)[key] = 'Not Run';
          else if (key !== 'internalId') (tc as any)[key] = ''; // Initialize other fields
        }
      });

      // A valid test case row should at least have a testCaseId or some descriptive content
      if (hasContent && (tc.testCaseId || tc.description || tc.stepsToReproduce)) { 
        testCases.push(tc as TestCaseWithExecutionStatus);
      }
    }
  }
  return testCases;
};


export const convertTestCasesToMarkdown = (testCases: (TestCase | TestCaseWithExecutionStatus)[]): string => {
  if (!testCases || testCases.length === 0) return '';

  const hasExecutionData = testCases.some(tc => 'executionStatus' in tc && (tc as TestCaseWithExecutionStatus).executionStatus !== undefined && (tc as TestCaseWithExecutionStatus).executionStatus !== null);
  
  const baseHeaders = ['Test Case ID', 'Feature/User Story', 'Description', 'Priority', 'Preconditions', 'Steps to Reproduce', 'Expected Results'];
  const executionHeaders = ['Execution Status', 'Execution Notes'];
  
  const headers = hasExecutionData ? [...baseHeaders, ...executionHeaders] : baseHeaders;

  const markdownRows = [
    `| ${headers.join(' | ')} |`,
    `| ${headers.map(() => '---').join(' | ')} |`,
    ...testCases.map(tc => {
      const rowData = [
        escapeMarkdownTableValue(tc.testCaseId),
        escapeMarkdownTableValue(tc.featureUserStory),
        escapeMarkdownTableValue(tc.description),
        escapeMarkdownTableValue(tc.priority),
        escapeMarkdownTableValue(tc.preconditions),
        escapeMarkdownTableValue(tc.stepsToReproduce),
        escapeMarkdownTableValue(tc.expectedResults),
      ];
      if (hasExecutionData) {
        const tcWithStatus = tc as TestCaseWithExecutionStatus;
        rowData.push(
          escapeMarkdownTableValue(tcWithStatus.executionStatus || 'Not Run'), 
          escapeMarkdownTableValue(tcWithStatus.executionNotes || '') 
        );
      }
      return `| ${rowData.join(' | ')} |`;
    })
  ];
  return markdownRows.join('\n');
};

