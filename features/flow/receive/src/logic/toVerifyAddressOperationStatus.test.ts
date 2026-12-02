import type { VerifyAddressOutcome } from "../types";
import { toVerifyAddressOperationStatus } from "./toVerifyAddressOperationStatus";

const JOB_ERROR = Object.assign(new Error("device unplugged"), { name: "DisconnectedDevice" });

describe("toVerifyAddressOperationStatus", () => {
  it.each<[VerifyAddressOutcome, unknown]>([
    ["displayed", { type: "succeeded" }],
    ["verified", { type: "succeeded" }],
    ["unsupported", { type: "succeeded", attributes: { outcome: "unsupported" } }],
    [
      "mismatch",
      {
        type: "failed",
        reason: "ERROR",
        attributes: { outcome: "mismatch", error_name: "AddressMismatch" },
      },
    ],
    [
      "failed",
      {
        type: "failed",
        reason: "ERROR",
        attributes: expect.objectContaining({
          error_name: "DisconnectedDevice",
          error_message: "device unplugged",
        }),
      },
    ],
    ["cancelled", { type: "failed", reason: "ABANDONED", attributes: { outcome: "refused" } }],
    ["dismissed", { type: "failed", reason: "ABANDONED" }],
  ])("should map %s after a job error", (outcome, status) => {
    expect(toVerifyAddressOperationStatus(outcome, JOB_ERROR)).toEqual(status);
  });

  it("should fail as an error without error fields when no error is known", () => {
    expect(toVerifyAddressOperationStatus("failed", undefined)).toEqual({
      type: "failed",
      reason: "ERROR",
      attributes: undefined,
    });
  });
});
