import React from "react";
import { Linking } from "react-native";
import { render, screen } from "@tests/test-renderer";
import { DeviceModelId } from "@ledgerhq/device-management-kit";
import { Spot } from "@ledgerhq/lumen-ui-rnative";
import { useGetAgentIntentQuery } from "@domain/api-agent-intent";
import type { AgentIntentRecord } from "@domain/entity-agent-intent";
import {
  mockAgentIntentRecord,
  mockEvmSendOperation,
} from "@domain/entity-agent-intent/schema.mock";
import type { AgentIntentSignIntentJobState } from "@features/platform-intent-agent-intent-sign";
import { SwapBlockedError } from "@features/platform-agent-intent/swap";
import { AgentIntentSignIntentComponentLWM } from "./componentLWM";

jest.mock("@domain/api-agent-intent", () => ({
  ...jest.requireActual("@domain/api-agent-intent"),
  useGetAgentIntentQuery: jest.fn(),
}));

const SEND_ETH = mockAgentIntentRecord({ intent: mockEvmSendOperation() });

function mockRecord(record: AgentIntentRecord | undefined) {
  jest
    .mocked(useGetAgentIntentQuery)
    .mockReturnValue({ data: record } as unknown as ReturnType<typeof useGetAgentIntentQuery>);
}

function renderComponent(jobState: AgentIntentSignIntentJobState | undefined) {
  const onClose = jest.fn();
  return {
    onClose,
    ...render(
      <AgentIntentSignIntentComponentLWM
        jobState={jobState}
        extraProps={{ intentId: SEND_ETH.id }}
        onClose={onClose}
      />,
    ),
  };
}

beforeEach(() => mockRecord(SEND_ETH));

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
    const { store } = renderComponent({ type: "broadcasting" });

    expect(screen.getByText("Sending the transaction…")).toBeVisible();
    expect(store.getState().appstate.modalLock).toBe(false);
  });

  it("should confirm the sent transaction and let the user close", async () => {
    const { user, onClose, store } = renderComponent({ type: "submitted", outcome: "success" });

    expect(screen.getByText("Transaction sent")).toBeVisible();
    expect(
      screen.getByText(
        "Your account balance will be updated once the network confirms the transaction.",
      ),
    ).toBeVisible();
    expect(screen.queryByText("View in explorer")).toBeNull();
    expect(store.getState().appstate.modalLock).toBe(false);
    await user.press(screen.getByText("Close"));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("should open the submitted transaction in the explorer", async () => {
    const openURL = jest.spyOn(Linking, "openURL").mockResolvedValue(true);
    const { user, onClose } = renderComponent({
      type: "submitted",
      transactionId: "0xabc",
      outcome: "success",
    });

    await user.press(screen.getByText("View in explorer"));

    expect(openURL).toHaveBeenCalledWith("https://etherscan.io/tx/0xabc");
    expect(onClose).not.toHaveBeenCalled();
  });

  it("should open the transaction the intent reports when the submit returned no id", async () => {
    const openURL = jest.spyOn(Linking, "openURL").mockResolvedValue(true);
    mockRecord({ ...SEND_ETH, context: { transactionId: "0xdef" } });
    const { user } = renderComponent({ type: "submitted", outcome: "success" });

    await user.press(screen.getByText("View in explorer"));

    expect(openURL).toHaveBeenCalledWith("https://etherscan.io/tx/0xdef");
  });

  it("should warn that the network did not confirm the signed transaction", async () => {
    const { user, onClose, store } = renderComponent({
      type: "submitted",
      transactionId: "0xabc",
      outcome: "pending",
    });

    expect(screen.getByText("Transaction not confirmed")).toBeVisible();
    expect(screen.queryByText("View in explorer")).toBeNull();
    expect(store.getState().appstate.modalLock).toBe(false);
    await user.press(screen.getByText("Close"));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("should let the user close after the transaction failed on the network", async () => {
    const { user, onClose, store } = renderComponent({ type: "submitted", outcome: "failed" });

    expect(screen.getByText("The transaction failed on the network")).toBeVisible();
    expect(store.getState().appstate.modalLock).toBe(false);
    await user.press(screen.getByText("Close"));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("should show a refusal on the device as info and let the user close it", async () => {
    const retry = jest.fn();
    const { user, onClose, store } = renderComponent({ type: "refused", retry });

    expect(screen.getByText("Rejected on Ledger device")).toBeVisible();
    expect(
      screen.getByText("You have rejected the transaction on your Ledger device."),
    ).toBeVisible();
    expect(screen.UNSAFE_getByType(Spot).props.appearance).toBe("muted");
    expect(store.getState().appstate.modalLock).toBe(false);
    await user.press(screen.getByText("Close"));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(retry).not.toHaveBeenCalled();
  });

  it("should let the user try again after refusing on the device", async () => {
    const retry = jest.fn();
    const { user, onClose } = renderComponent({ type: "refused", retry });

    await user.press(screen.getByText("Try again"));

    expect(retry).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
  });

  it("should show a failure as an error and let the user close it", async () => {
    const { user, onClose } = renderComponent({ type: "error", error: new Error("boom") });

    expect(screen.getByTestId("agent-intent-sign-error")).toBeVisible();
    expect(screen.UNSAFE_getByType(Spot).props.appearance).toBe("error");
    await user.press(screen.getByText("Close"));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("should say why a swap could not be prepared", () => {
    renderComponent({ type: "error", error: new SwapBlockedError("value_mismatch") });

    expect(
      screen.getByText(
        "The provider's transaction would send a different amount than this swap states",
      ),
    ).toBeVisible();
  });
});
