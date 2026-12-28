import React, { useMemo } from "react";
import type { AddAccountExecutor } from "@features/flow-account-add";
import {
  DeviceIntentExecutor,
  type InitializationInput,
} from "LLM/components/DeviceIntentExecutor";

export const AddAccountExecutorLWM: AddAccountExecutor<InitializationInput, string> = props => {
  const { sourceFlow } = props;
  const analyticsProperties = useMemo(() => ({ source: sourceFlow }), [sourceFlow]);

  return (
    <DeviceIntentExecutor
      {...props}
      sourceFlow="add_account"
      analyticsProperties={analyticsProperties}
    />
  );
};
