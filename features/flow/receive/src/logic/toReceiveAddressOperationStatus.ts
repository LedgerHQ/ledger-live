import { toErrorAttributes } from "@shared/observability-operations";
import type { OperationStatus } from "@shared/observability-operations-react";
import type { ReceiveScreenState } from "./toReceiveScreenState";

const RUNNING: OperationStatus = { type: "running" };

export function toReceiveAddressOperationStatus({
  data,
  isSanctioned,
  isAddressShown,
  isCovered,
}: Readonly<{
  data: ReceiveScreenState;
  isSanctioned: boolean;
  isAddressShown: boolean;
  isCovered: boolean;
}>): OperationStatus {
  const succeededUnlessCovered = (outcome?: string): OperationStatus =>
    isCovered ? RUNNING : { type: "succeeded", attributes: outcome ? { outcome } : undefined };

  switch (data.type) {
    case "loading":
      return RUNNING;
    case "error":
      return { type: "failed", reason: "ERROR", attributes: toErrorAttributes(data.error) };
    case "onboardingRequired":
      return succeededUnlessCovered("onboarding_required");
    case "activationRequired":
      return succeededUnlessCovered("activation_required");
    case "ready":
      if (isSanctioned) return succeededUnlessCovered("sanctioned");
      return isAddressShown ? succeededUnlessCovered() : RUNNING;
  }
}
