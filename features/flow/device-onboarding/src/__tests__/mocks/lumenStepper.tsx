import React from "react";

type StepperProps = Readonly<{ currentStep: number; totalSteps: number; label?: string }>;

function Stepper({ currentStep, totalSteps, label }: StepperProps) {
  return (
    <div data-testid="stepper" data-current-step={currentStep} data-total-steps={totalSteps}>
      {label}
    </div>
  );
}

const lumen = jest.requireActual("@ledgerhq/lumen-ui-react");

module.exports = new Proxy(lumen, {
  get: (target, property) => (property === "Stepper" ? Stepper : target[property]),
});
