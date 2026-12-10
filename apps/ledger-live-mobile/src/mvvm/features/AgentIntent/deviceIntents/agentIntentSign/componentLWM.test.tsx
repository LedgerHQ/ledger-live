import React from "react";
import { render, screen } from "@tests/test-renderer";
import { DeviceModelId } from "@ledgerhq/device-management-kit";
import type { AgentIntentSignIntentJobState } from "@features/platform-intent-agent-intent-sign";
import { AgentIntentSignIntentComponentLWM } from "./componentLWM";

function renderComponent(jobState: AgentIntentSignIntentJobState | undefined, onClose = jest.fn()) {
  return {
    onClose,
    ...render(
      <AgentIntentSignIntentComponentLWM
        jobState={jobState}
        extraProps={undefined}
        onClose={onClose}
      />,
    ),
  };
}

describe("AgentIntentSignIntentComponentLWM", () => {
  it("should show the transaction being prepared without locking the drawer", () => {
    const { store } = renderComponent({ type: "crafting" });

    expect(screen.getByText("Preparing the transaction…")).toBeVisible();
    expect(store.getState().appstate.modalLock).toBe(false);
  });

  it("should ask to continue on the device and lock the drawer while signing", () => {
    const { store } = renderComponent({
      type: "signing",
      deviceModelId: DeviceModelId.FLEX,
      deviceName: "My Flex",
    });

    expect(screen.getByText("Continue on your Ledger Flex")).toBeVisible();
    expect(store.getState().appstate.modalLock).toBe(true);
  });

  it("should lock the drawer while the signature is submitted", () => {
    const { store } = renderComponent({ type: "submitting" });

    expect(screen.getByText("Sending the transaction…")).toBeVisible();
    expect(store.getState().appstate.modalLock).toBe(true);
  });

  it("should leave the drawer dismissible while the broadcast is followed", () => {
    const { store } = renderComponent({ type: "submitted", outcome: "pending" });

    expect(screen.getByText("Sending the transaction…")).toBeVisible();
    expect(store.getState().appstate.modalLock).toBe(false);
  });

  it("should let the user close after the transaction failed on the network", async () => {
    const { user, onClose, store } = renderComponent({ type: "submitted", outcome: "failed" });

    expect(screen.getByText("The transaction failed on the network")).toBeVisible();
    expect(store.getState().appstate.modalLock).toBe(false);
    await user.press(screen.getByText("Close"));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("should let the user close after refusing on the device", async () => {
    const { user, onClose } = renderComponent({ type: "refused" });

    expect(screen.getByText("You rejected the transaction on your device")).toBeVisible();
    await user.press(screen.getByText("Close"));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("should let the user close after a failure", async () => {
    const { user, onClose } = renderComponent({ type: "error", error: new Error("boom") });

    expect(screen.getByTestId("agent-intent-sign-error")).toBeVisible();
    await user.press(screen.getByText("Close"));

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
