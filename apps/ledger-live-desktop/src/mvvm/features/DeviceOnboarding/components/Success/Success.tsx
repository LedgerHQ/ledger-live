import React from "react";
import { SuccessScreen } from "@features/flow-device-onboarding/web";
import { useUnseededSuccessFinish } from "../../hooks/useUnseededSuccessFinish";
import type { UnseededSuccessProps } from "./types";

/** A new seed: the onboarding is completed when the user presses "Explore now". */
export function Success(props: UnseededSuccessProps) {
  return <SuccessScreen onFinish={useUnseededSuccessFinish(props)} />;
}
