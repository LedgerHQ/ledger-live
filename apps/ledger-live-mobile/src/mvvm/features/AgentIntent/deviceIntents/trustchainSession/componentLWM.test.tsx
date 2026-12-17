import React from "react";
import { DeviceModelId } from "@ledgerhq/device-management-kit";
import type { TrustchainSessionJobState } from "@features/platform-intent-wallet-sync";
import { render, screen } from "@tests/test-renderer";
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

  it("should show the compact loading screen between device steps, not the device confirmation", () => {
    const { showJobState } = renderSession(AWAITING_CONFIRMATION);

    showJobState({ type: "processing" });

    expect(screen.getByTestId("agent-intent-device-step-processing")).toBeVisible();
    expect(screen.queryByTestId("agent-intent-device-step-continue-on-device")).toBeNull();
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

  it.each<[TrustchainSessionActivity, string]>([
    ["connecting-ledger-sync", "Connecting to Ledger Sync"],
    ["connecting-agent-intent", "Connecting to Ledger Agent Intent"],
    ["registering-agent", "Registering agent"],
  ])("should name the enrolment step %s while the device works", (activity, title) => {
    renderSession({ type: "processing" }, activity);

    expect(screen.getByText(title)).toBeVisible();
  });

  it("should ask to continue on the device instead of naming the enrolment step", () => {
    renderSession(AWAITING_CONFIRMATION, "registering-agent");

    expect(screen.queryByText("Registering agent")).toBeNull();
    expect(screen.getByTestId("agent-intent-device-step-continue-on-device")).toBeVisible();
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
