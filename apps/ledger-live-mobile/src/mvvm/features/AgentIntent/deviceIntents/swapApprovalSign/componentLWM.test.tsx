import React from "react";
import { render, screen } from "@tests/test-renderer";
import { DeviceModelId } from "@ledgerhq/types-devices";
import type { SignTransactionIntentWithResultJobState } from "@ledgerhq/live-common/intents/signTransactionIntent";
import { SwapApprovalSignComponentLWM } from "./componentLWM";

function renderSignature(jobState: SignTransactionIntentWithResultJobState | undefined) {
  return render(
    <SwapApprovalSignComponentLWM
      jobState={jobState}
      extraProps={{ sponsoredTransfer: false }}
      onClose={jest.fn()}
    />,
  );
}

describe("SwapApprovalSignComponentLWM", () => {
  it.each<SignTransactionIntentWithResultJobState>([
    { type: "pending", deviceModelId: DeviceModelId.stax },
    { type: "device-signature-requested", deviceModelId: DeviceModelId.stax },
    { type: "device-streaming", progress: 0.5 },
    { type: "device-signature-granted", deviceModelId: DeviceModelId.stax },
  ])("should lock the sheet while the device signs ($type)", jobState => {
    const { store } = renderSignature(jobState);

    expect(store.getState().appstate.modalLock).toBe(true);
  });

  it("should let the user close a cancelled signature", () => {
    const { store } = renderSignature({ type: "cancelled", retry: jest.fn() });

    expect(store.getState().appstate.modalLock).toBe(false);
  });

  it("should let the user close a failed signature", () => {
    const { store } = renderSignature({
      type: "error",
      error: new Error("boom"),
      retry: jest.fn(),
    });

    expect(screen.getByTestId("agent-intent-approval-sign-error")).toBeVisible();
    expect(store.getState().appstate.modalLock).toBe(false);
  });
});
