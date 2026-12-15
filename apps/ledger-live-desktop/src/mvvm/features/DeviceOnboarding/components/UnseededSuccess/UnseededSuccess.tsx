import React from "react";
import { UnseededSuccessScreen } from "@features/flow-device-onboarding/web";
import { useUnseededSuccessFinish } from "../../hooks/useUnseededSuccessFinish";
import type { UnseededSuccessProps } from "../Success/types";

/** A restore: the onboarding is completed when the user presses "Explore now". */
export function UnseededSuccess(props: UnseededSuccessProps) {
  return <UnseededSuccessScreen onDone={useUnseededSuccessFinish(props)} />;
}
