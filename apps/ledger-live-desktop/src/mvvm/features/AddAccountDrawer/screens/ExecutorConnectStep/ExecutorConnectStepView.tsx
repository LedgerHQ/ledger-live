import React from "react";
import AddAccountOnExecutor from "../AddAccountOnExecutor";
import type { ExecutorConnectStepViewModel } from "./types";

export function ExecutorConnectStepView(model: ExecutorConnectStepViewModel) {
  switch (model.kind) {
    case "onboarding":
      return (
        <div className="flex h-full w-full flex-1 flex-col px-8" data-test-id="content">
          <model.Step
            currency={model.currency}
            selectedAccounts={model.accounts}
            sessionDevice={model.sessionDevice}
            onComplete={model.onComplete}
          />
        </div>
      );
    case "intro":
      return (
        <div className="flex h-full w-full flex-1 flex-col px-8" data-test-id="content">
          <model.Intro onAllow={model.onAllow} onCancel={model.onCancel} />
        </div>
      );
    case "executor":
      return (
        <div
          className="flex h-full w-full flex-1 flex-col overflow-y-auto px-8 [scrollbar-width:none]"
          data-test-id="content"
        >
          <AddAccountOnExecutor {...model.executorProps} />
        </div>
      );
  }
}
