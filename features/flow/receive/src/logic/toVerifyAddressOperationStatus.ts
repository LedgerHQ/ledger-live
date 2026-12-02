import { toErrorAttributes } from "@shared/observability-operations";
import type { TerminalOperationStatus } from "@shared/observability-operations-react";
import type { VerifyAddressOutcome } from "../types";

export function toVerifyAddressOperationStatus(
  outcome: VerifyAddressOutcome,
  lastError: unknown,
): TerminalOperationStatus {
  switch (outcome) {
    case "displayed":
    case "verified":
      return { type: "succeeded" };
    case "unsupported":
      return { type: "succeeded", attributes: { outcome: "unsupported" } };
    case "mismatch":
      return {
        type: "failed",
        reason: "ERROR",
        attributes: { outcome: "mismatch", error_name: "AddressMismatch" },
      };
    case "failed":
      return {
        type: "failed",
        reason: "ERROR",
        attributes: lastError === undefined ? undefined : toErrorAttributes(lastError),
      };
    case "cancelled":
      return { type: "failed", reason: "ABANDONED", attributes: { outcome: "refused" } };
    case "dismissed":
      return { type: "failed", reason: "ABANDONED" };
  }
}
