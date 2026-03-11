
import React, { useState, ChangeEvent } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { TestCaseWithExecutionStatus, ExecutionStatus, TestCase } from '../types';

interface ManualExecutionTableProps {
  testCases: TestCaseWithExecutionStatus[];
  onTestCasesChange: (updatedTestCases: TestCaseWithExecutionStatus[]) => void;
  isLoading: boolean; // General loading state from App
}

const ManualExecutionTable: React.FC<ManualExecutionTableProps> = ({ 
    testCases, 
    onTestCasesChange,
    isLoading
}) => {
  const handleStatusChange = (internalId: string, newStatus: ExecutionStatus) => {
    const updatedTestCases = testCases.map(tc => 
      tc.internalId === internalId ? { ...tc, executionStatus: newStatus } : tc
    );
    onTestCasesChange(updatedTestCases);
  };

  const handleNotesChange = (internalId: string, notes: string) => {
    const updatedTestCases = testCases.map(tc => 
      tc.internalId === internalId ? { ...tc, executionNotes: notes } : tc
    );
    onTestCasesChange(updatedTestCases);
  };

  const executionStatusOptions: ExecutionStatus[] = ['Not Run', 'Pass', 'Fail', 'Skipped'];

  const columns = [
    { key: 'testCaseId', label: 'TC ID', readOnly: true },
    { key: 'description', label: 'Description', readOnly: true, widthClass: 'w-1/4' },
    { key: 'stepsToReproduce', label: 'Steps', readOnly: true, widthClass: 'w-1/4' },
    { key: 'expectedResults', label: 'Expected Results', readOnly: true, widthClass: 'w-1/4' },
    { key: 'executionStatus', label: 'Status', readOnly: false, widthClass: 'w-1/12' },
    { key: 'executionNotes', label: 'Actual Result / Notes', readOnly: false, widthClass: 'w-1/4' },
  ];

  if (isLoading) {
    return <p className="text-center py-4 text-slate-500">Loading test cases for execution...</p>;
  }
  
  if (!testCases || testCases.length === 0) {
    return <p className="text-center py-4 text-slate-500">No test cases loaded for manual execution. Please design or simulate test cases in previous stages.</p>;
  }

  return (
    <div className="overflow-x-auto relative sm:rounded-lg bg-white p-1">
      <p className="text-sm text-slate-600 my-2 px-1">
        Update the execution status and add notes for each test case below.
      </p>
      <table className="w-full text-sm text-left text-slate-700">
        <thead className="text-xs text-slate-700 uppercase bg-slate-100">
          <tr>
            {columns.map(col => (
              <th key={col.key} scope="col" className={`px-3 py-2 sm:px-4 sm:py-3 ${col.widthClass || ''}`}>
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {testCases.map((tc) => (
            <tr key={tc.internalId} className="bg-white border-b hover:bg-slate-50">
              {columns.map(col => (
                <td key={col.key} className={`px-3 py-2 sm:px-4 sm:py-3 align-top ${col.widthClass || ''}`}>
                  {col.key === 'executionStatus' ? (
                    <select
                      value={tc.executionStatus || 'Not Run'}
                      onChange={(e) => handleStatusChange(tc.internalId, e.target.value as ExecutionStatus)}
                      className="w-full p-1 border border-slate-300 rounded-sm text-sm focus:ring-primary focus:border-primary bg-white"
                      disabled={isLoading}
                    >
                      {executionStatusOptions.map(status => (
                        <option key={status} value={status || ''}>{status || 'Not Run'}</option>
                      ))}
                    </select>
                  ) : col.key === 'executionNotes' ? (
                    <textarea
                      value={tc.executionNotes || ''}
                      onChange={(e) => handleNotesChange(tc.internalId, e.target.value)}
                      className="w-full p-1 border border-slate-300 rounded-sm text-sm min-h-[60px] focus:ring-primary focus:border-primary"
                      placeholder="Enter actual result or execution notes..."
                      rows={2}
                      disabled={isLoading}
                    />
                  ) : (
                    <div className="whitespace-pre-wrap min-h-[20px] prose prose-xs">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>{tc[col.key as keyof TestCaseWithExecutionStatus] as string || ''}</ReactMarkdown>
                    </div>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default ManualExecutionTable;
