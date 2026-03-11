
import React, { useState, ChangeEvent } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { TestCase } from '../types';
import { generateUUID } from '../utils/testCaseParser'; // For new rows

interface TestCaseTableProps {
  testCases: TestCase[];
  onTestCasesChange: (updatedTestCases: TestCase[]) => void;
  isLoadingAiRefinement: boolean;
  onRefineWithAi: (testCasesToRefine: TestCase[]) => void;
}

const TestCaseTable: React.FC<TestCaseTableProps> = ({ 
    testCases, 
    onTestCasesChange,
    isLoadingAiRefinement,
    onRefineWithAi 
}) => {
  const [editingCell, setEditingCell] = useState<{ rowIndex: number; columnKey: keyof TestCase } | null>(null);
  const [editingValue, setEditingValue] = useState<string>('');

  const handleCellClick = (rowIndex: number, columnKey: keyof TestCase, currentValue: string) => {
    setEditingCell({ rowIndex, columnKey });
    setEditingValue(currentValue);
  };

  const handleEditChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setEditingValue(e.target.value);
  };

  const handleEditSave = () => {
    if (editingCell) {
      const updatedTestCases = testCases.map((tc, index) => {
        if (index === editingCell.rowIndex) {
          return { ...tc, [editingCell.columnKey]: editingValue };
        }
        return tc;
      });
      onTestCasesChange(updatedTestCases);
      setEditingCell(null);
      setEditingValue('');
    }
  };
  
  const handleEditKeyDown = (e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && editingCell?.columnKey !== 'stepsToReproduce' && editingCell?.columnKey !== 'expectedResults' && editingCell?.columnKey !== 'preconditions' && editingCell?.columnKey !== 'description') {
      handleEditSave();
    } else if (e.key === 'Escape') {
      setEditingCell(null);
      setEditingValue('');
    }
  };


  const addRow = () => {
    const newTestCase: TestCase = {
      internalId: generateUUID(),
      testCaseId: `TC_NEW_${testCases.length + 1}`,
      featureUserStory: '',
      description: '',
      priority: 'P2',
      preconditions: '',
      stepsToReproduce: '',
      expectedResults: '',
    };
    onTestCasesChange([...testCases, newTestCase]);
  };

  const deleteRow = (internalId: string) => {
    if (window.confirm('Are you sure you want to delete this test case?')) {
      onTestCasesChange(testCases.filter(tc => tc.internalId !== internalId));
    }
  };

  const columns: { key: keyof TestCase; label: string; isTextArea?: boolean }[] = [
    { key: 'testCaseId', label: 'TC ID' },
    { key: 'featureUserStory', label: 'Feature/Story' },
    { key: 'description', label: 'Description', isTextArea: true },
    { key: 'priority', label: 'Priority' },
    { key: 'preconditions', label: 'Preconditions', isTextArea: true },
    { key: 'stepsToReproduce', label: 'Steps', isTextArea: true },
    { key: 'expectedResults', label: 'Expected Results', isTextArea: true },
  ];

  return (
    <div className="overflow-x-auto relative sm:rounded-lg bg-white p-1">
      <div className="my-2 flex justify-between items-center">
        <button
            onClick={addRow}
            className="px-3 py-1.5 text-xs sm:text-sm font-medium text-white bg-primary rounded-md hover:bg-primary-hover transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
        >
            Add Test Case
        </button>
        <button
            onClick={() => onRefineWithAi(testCases)}
            disabled={isLoadingAiRefinement || testCases.length === 0}
            className="px-3 py-1.5 text-xs sm:text-sm font-medium text-primary border border-primary rounded-md hover:bg-primary hover:text-white transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
            aria-live="polite"
        >
            {isLoadingAiRefinement ? 'AI Refining...' : 'Refine All with AI'}
        </button>
      </div>
      <table className="w-full text-sm text-left text-slate-700 ">
        <thead className="text-xs text-slate-700 uppercase bg-slate-100">
          <tr>
            {columns.map(col => (
              <th key={col.key} scope="col" className="px-3 py-2 sm:px-4 sm:py-3">
                {col.label}
              </th>
            ))}
            <th scope="col" className="px-3 py-2 sm:px-4 sm:py-3 text-right">
              Actions
            </th>
          </tr>
        </thead>
        <tbody>
          {testCases.map((tc, rowIndex) => (
            <tr key={tc.internalId} className="bg-white border-b hover:bg-slate-50">
              {columns.map(col => (
                <td key={col.key} className="px-3 py-2 sm:px-4 sm:py-3 align-top" onClick={() => !editingCell || editingCell.rowIndex !== rowIndex || editingCell.columnKey !== col.key ? handleCellClick(rowIndex, col.key, tc[col.key] as string) : null }>
                  {editingCell && editingCell.rowIndex === rowIndex && editingCell.columnKey === col.key ? (
                    col.isTextArea ? (
                      <textarea
                        value={editingValue}
                        onChange={handleEditChange}
                        onBlur={handleEditSave}
                        onKeyDown={handleEditKeyDown}
                        className="w-full p-1 border border-primary rounded-sm text-sm min-h-[60px]"
                        autoFocus
                      />
                    ) : (
                      <input
                        type="text"
                        value={editingValue}
                        onChange={handleEditChange}
                        onBlur={handleEditSave}
                        onKeyDown={handleEditKeyDown}
                        className="w-full p-1 border border-primary rounded-sm text-sm"
                        autoFocus
                      />
                    )
                  ) : (
                    <div className="whitespace-pre-wrap min-h-[20px] min-w-[50px] cursor-text prose prose-xs">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>{tc[col.key] as string || ''}</ReactMarkdown>
                    </div>
                  )}
                </td>
              ))}
              <td className="px-3 py-2 sm:px-4 sm:py-3 text-right align-top">
                <button
                  onClick={() => deleteRow(tc.internalId)}
                  className="font-medium text-red-500 hover:text-red-700 text-xs"
                  aria-label={`Delete test case ${tc.testCaseId}`}
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
          {testCases.length === 0 && (
            <tr>
                <td colSpan={columns.length + 1} className="text-center py-4 text-slate-500">
                    No test cases yet. Add one or generate them first.
                </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};

export default TestCaseTable;
