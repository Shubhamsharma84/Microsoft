
import React from 'react';
import { TestAspect, TestAspectOption } from '../types';
import { LIFECYCLE_STAGES_CONFIG } from '../constants'; // Import the centralized config

interface LifecycleStepProps {
  title: string;
  isLast?: boolean;
  onClick: () => void;
  isActive?: boolean;
}

const LifecycleStepUI: React.FC<LifecycleStepProps> = ({ title, isLast, onClick, isActive }) => {
  return (
    <>
      <button
        onClick={onClick}
        className={`flex flex-col items-center text-center w-full h-full focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 rounded-lg group ${isActive ? 'ring-2 ring-primary ring-offset-2' : ''}`}
        aria-label={`Select testing phase: ${title}`}
      >
        <div className={`bg-card-bg shadow-md rounded-lg p-3 sm:p-4 w-full h-full flex flex-col justify-center items-center border ${isActive ? 'border-primary' : 'border-slate-200'} group-hover:border-primary transition-all duration-150`}>
          <h3 className={`text-xs sm:text-sm font-semibold ${isActive ? 'text-primary' : 'text-dark-text'} group-hover:text-primary transition-colors duration-150`}>{title}</h3>
        </div>
      </button>
      {!isLast && (
        <div className="flex items-center justify-center text-secondary self-center mt-0 mx-1 sm:mx-2">
          <svg
            className="w-4 h-4 sm:w-5 sm:h-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"></path>
          </svg>
        </div>
      )}
    </>
  );
};

interface TestLifecycleStepperProps {
    onStepClick: (aspect: TestAspect) => void;
    currentAspect: TestAspect;
}

const TestLifecycleStepper: React.FC<TestLifecycleStepperProps> = ({ onStepClick, currentAspect }) => {
  return (
    <div className="mb-6 lg:mb-8 p-4 sm:p-6 bg-card-bg shadow-lg rounded-lg border border-slate-200">
      <h2 className="text-lg sm:text-xl font-semibold text-dark-text mb-3 sm:mb-4 text-center sm:text-left">
        Test Life Cycle Assistant
      </h2>
      <div className="flex flex-col sm:flex-row items-stretch justify-between gap-2 sm:gap-1">
        {LIFECYCLE_STAGES_CONFIG.map((stepConfig, index) => (
          <React.Fragment key={stepConfig.value}>
            <div className={`flex items-center ${index > 0 ? 'mt-2 sm:mt-0' : ''} ${index < LIFECYCLE_STAGES_CONFIG.length -1 ? 'flex-grow' : 'flex-grow sm:flex-grow-0 sm:min-w-[calc(20%-0.5rem)]' } `}> {/* Adjusted min-width for 5 items */}
              <LifecycleStepUI
                title={stepConfig.label} 
                isLast={index === LIFECYCLE_STAGES_CONFIG.length - 1}
                onClick={() => onStepClick(stepConfig.value)}
                isActive={currentAspect === stepConfig.value}
              />
            </div>
          </React.Fragment>
        ))}
      </div>
      <p className="text-xs sm:text-sm text-slate-500 mt-3 text-center sm:text-left">
        Click a step above or select an option below to align the AI with your current testing stage. Output from one stage can be used as input for the next.
      </p>
    </div>
  );
};

export default TestLifecycleStepper;
