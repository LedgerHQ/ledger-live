import React from "react";
import { DeviceModelId } from "@ledgerhq/device-management-kit";
import type { TrustchainSessionJobState } from "@features/platform-intent-wallet-sync";
import { fireEvent, render, screen } from "@tests/test-renderer";
import { createTrustchainSessionComponentLWM } from "./componentLWM";
import {
  createTrustchainSessionActivityStore,
  type TrustchainSessionActivity,
} from "./sessionActivity";

const AWAITING_CONFIRMATION: TrustchainSessionJobState = {
  type: "awaiting-device-confirmation",
  deviceModelId: DeviceModelId.STAX,
  deviceName: "Lily's Ledger",
};

function renderSession(
  jobState: TrustchainSessionJobState | undefined,
  activity?: TrustchainSessionActivity,
) {
  const activityStore = createTrustchainSessionActivityStore();
  activityStore.show(activity);
  const TrustchainSessionComponentLWM = createTrustchainSessionComponentLWM(activityStore);
  const onClose = jest.fn();
  const rendered = render(
    <TrustchainSessionComponentLWM jobState={jobState} extraProps={undefined} onClose={onClose} />,
  );
  return {
    ...rendered,
    showJobState: (state: TrustchainSessionJobState) =>
      rendered.rerender(
        <TrustchainSessionComponentLWM jobState={state} extraProps={undefined} onClose={onClose} />,
      ),
  };
}

function layOut(height: number) {
  fireEvent(screen.getByTestId("agent-intent-device-step-content"), "layout", {
    nativeEvent: { layout: { x: 0, y: 0, width: 360, height } },
  });
}

describe("TrustchainSessionComponentLWM", () => {
  it("should keep the drawer locked from the start of the device step until its outcome", () => {
    const { store, showJobState } = renderSession(undefined);
    const lockedSteps: TrustchainSessionJobState[] = [
      { type: "pending" },
      AWAITING_CONFIRMATION,
      { type: "processing" },
      { type: "pending" },
      AWAITING_CONFIRMATION,
    ];

    expect(store.getState().appstate.modalLock).toBe(true);
    for (const jobState of lockedSteps) {
      showJobState(jobState);
      expect(store.getState().appstate.modalLock).toBe(true);
    }

    showJobState({ type: "device-rejected", error: new Error("refused"), retry: jest.fn() });
    expect(store.getState().appstate.modalLock).toBe(false);
  });

  it("should keep the height of the device confirmation while it loads between device steps", () => {
    const { showJobState } = renderSession(AWAITING_CONFIRMATION);
    layOut(420);

    showJobState({ type: "processing" });
    layOut(160);

    expect(screen.getByTestId("agent-intent-device-step-processing")).toBeVisible();
    expect(screen.getByTestId("agent-intent-device-step-content")).toHaveStyle({ minHeight: 420 });
  });

  it.each<TrustchainSessionJobState | undefined>([
    undefined,
    { type: "pending" },
    { type: "processing" },
  ])("should explain the slow account access removal and keep the drawer locked (%o)", jobState => {
    const { store } = renderSession(jobState, "removing-account-access");

    expect(screen.getByText("Removing account access")).toBeVisible();
    expect(screen.getByText("This can take a few minutes. Keep the app open.")).toBeVisible();
    expect(store.getState().appstate.modalLock).toBe(true);
  });

  it("should ask to continue on the device when it asks for a confirmation during the removal", () => {
    renderSession(AWAITING_CONFIRMATION, "removing-account-access");

    expect(screen.getByText("Continue on your Ledger Stax")).toBeVisible();
    expect(screen.queryByText("Removing account access")).toBeNull();
  });

  it("should show the plain loading screen while processing without an activity", () => {
    renderSession({ type: "processing" });

    expect(screen.getByTestId("agent-intent-device-step-processing")).toBeVisible();
    expect(screen.queryByText("Removing account access")).toBeNull();
  });
});
