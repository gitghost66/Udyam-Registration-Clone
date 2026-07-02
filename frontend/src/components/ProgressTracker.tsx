import React from "react";

interface ProgressTrackerProps {
  currentStep: number;
}

const steps = [
  { id: 1, label: "Aadhaar Verification" },
  { id: 2, label: "PAN & Business" },
];

export default function ProgressTracker({ currentStep }: ProgressTrackerProps) {
  return (
    <div className="stepper" role="navigation" aria-label="Registration steps">
      {steps.map((step, i) => {
        const isDone = currentStep > step.id;
        const isActive = currentStep === step.id;
        const stateClass = isDone ? "done" : isActive ? "active" : "pending";

        return (
          <React.Fragment key={step.id}>
            <div className="stepper-step">
              <div className={`stepper-circle ${stateClass}`} aria-current={isActive ? "step" : undefined}>
                {isDone ? (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                ) : (
                  step.id
                )}
              </div>
              <span className={`stepper-label ${stateClass}`}>{step.label}</span>
            </div>

            {i < steps.length - 1 && (
              <div className="stepper-line" role="presentation">
                <div
                  className="stepper-line-fill"
                  style={{ width: currentStep > step.id ? "100%" : "0%" }}
                />
              </div>
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}
