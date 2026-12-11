import React from "react";
import { render, screen, within } from "@tests/test-renderer";
import type { SwapApprovalSheet } from "../../screens/AgentIntentRequest/useAgentIntentSwapApproval";
import { AgentIntentSwapApprovalSheet } from "./index";

jest.mock("LLM/components/DeviceIntentExecutor", () => {
  const { View } = require("react-native");
  return { DeviceIntentExecutor: () => <View testID="device-intent-executor" /> };
});
jest.mock("@shared/ui-queued-bottom-sheet", () => {
  const { View } = require("react-native");
  return {
    ...jest.requireActual("@shared/ui-queued-bottom-sheet"),
    QueuedBottomSheet: ({
      children,
      footer,
      isRequestingToBeOpened,
    }: {
      children: React.ReactNode;
      footer?: React.ReactNode;
      isRequestingToBeOpened: boolean;
    }) =>
      isRequestingToBeOpened ? (
        <View testID="approval-sheet-open">
          {children}
          {footer ? <View testID="approval-sheet-footer">{footer}</View> : null}
        </View>
      ) : null,
  };
});
jest.mock("@ledgerhq/lumen-ui-rnative", () => {
  const { View } = require("react-native");
  return {
    ...jest.requireActual("@ledgerhq/lumen-ui-rnative"),
    BottomSheetScrollView: ({ children }: { children: React.ReactNode }) => <View>{children}</View>,
    BottomSheetHeader: () => null,
  };
});

const TOKEN = { contract: "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48", name: "USD Coin" };

function sheetWith(overrides: Partial<SwapApprovalSheet>): SwapApprovalSheet {
  return {
    isOpen: true,
    stage: undefined,
    signing: undefined,
    onClose: jest.fn(),
    onIntentJobComplete: jest.fn(),
    onUserCancel: jest.fn(),
    ...overrides,
  };
}

describe("AgentIntentSwapApprovalSheet", () => {
  it("should offer to approve the sold token, with what the provider can access", async () => {
    const onApprove = jest.fn();
    const { user } = render(
      <AgentIntentSwapApprovalSheet
        sheet={sheetWith({
          stage: {
            step: "offer",
            provider: "1inch",
            amount: "10",
            ticker: "USDC",
            token: TOKEN,
            onApprove,
            onLearnMore: jest.fn(),
          },
        })}
      />,
    );

    expect(screen.getByText("Token approval required before this swap")).toBeVisible();
    expect(
      screen.getByText("1inch can only access 10 USDC. This allows it to swap on your behalf."),
    ).toBeVisible();
    expect(screen.getByText("USD Coin")).toBeVisible();
    expect(screen.getByText(TOKEN.contract)).toBeVisible();
    await user.press(screen.getByText("Approve USDC"));

    expect(onApprove).toHaveBeenCalledTimes(1);
  });

  it("should warn about an approval that was not confirmed yet", () => {
    render(
      <AgentIntentSwapApprovalSheet
        sheet={sheetWith({
          stage: {
            step: "offer",
            provider: "1inch",
            amount: "10",
            ticker: "USDC",
            token: TOKEN,
            unconfirmedHash: "0xabc",
            onApprove: jest.fn(),
            onLearnMore: jest.fn(),
          },
        })}
      />,
    );

    expect(
      screen.getByText(
        "1inch can only access 10 USDC. This allows it to swap on your behalf. Approval 0xabc wasn't confirmed yet. Check it before approving again.",
      ),
    ).toBeVisible();
  });

  it("should ask for the article on token approvals", async () => {
    const onLearnMore = jest.fn();
    const { user } = render(
      <AgentIntentSwapApprovalSheet
        sheet={sheetWith({
          stage: {
            step: "offer",
            provider: "1inch",
            amount: "10",
            ticker: "USDC",
            token: TOKEN,
            onApprove: jest.fn(),
            onLearnMore,
          },
        })}
      />,
    );

    await user.press(screen.getByText("Learn more about token approvals"));

    expect(onLearnMore).toHaveBeenCalledTimes(1);
  });

  it("should ask to reset a USDT allowance first", async () => {
    const onReset = jest.fn();
    const { user } = render(
      <AgentIntentSwapApprovalSheet
        sheet={sheetWith({
          stage: { step: "reset", provider: "1inch", ticker: "USDT", token: TOKEN, onReset },
        })}
      />,
    );

    expect(screen.getByText("Reset your USDT approval first")).toBeVisible();
    await user.press(screen.getByText("Reset USDT approval"));

    expect(onReset).toHaveBeenCalledTimes(1);
  });

  it("should wait for the approval to be confirmed onchain", () => {
    render(
      <AgentIntentSwapApprovalSheet
        sheet={sheetWith({ stage: { step: "waiting", ticker: "USDC", resetting: false } })}
      />,
    );

    expect(screen.getByText("Waiting for onchain confirmation")).toBeVisible();
    expect(
      screen.getByText(
        "Your USDC approval was sent. You can close this window and come back to it with Review.",
      ),
    ).toBeVisible();
  });

  it("should let the user review the swap once the approval is confirmed", async () => {
    const onReviewSwap = jest.fn();
    const { user } = render(
      <AgentIntentSwapApprovalSheet
        sheet={sheetWith({ stage: { step: "confirmed", ticker: "USDC", onReviewSwap } })}
      />,
    );

    expect(
      screen.getByText("USDC is approved for this swap. You can review it now."),
    ).toBeVisible();
    await user.press(screen.getByText("Review swap"));

    expect(onReviewSwap).toHaveBeenCalledTimes(1);
  });

  it("should pin Review swap to the sheet footer, so the sheet resizing to the confirmed content cannot push it off screen", () => {
    render(
      <AgentIntentSwapApprovalSheet
        sheet={sheetWith({ stage: { step: "confirmed", ticker: "USDC", onReviewSwap: jest.fn() } })}
      />,
    );

    expect(
      within(screen.getByTestId("approval-sheet-footer")).getByText("Review swap"),
    ).toBeVisible();
    expect(
      within(screen.getByTestId("agent-intent-approval-confirmed")).queryByText("Review swap"),
    ).toBeNull();
  });

  it("should leave the footer out while nothing can be pressed", () => {
    render(
      <AgentIntentSwapApprovalSheet
        sheet={sheetWith({ stage: { step: "waiting", ticker: "USDC", resetting: false } })}
      />,
    );

    expect(screen.queryByTestId("approval-sheet-footer")).toBeNull();
  });

  it("should close on a failed approval", async () => {
    const onClose = jest.fn();
    const { user } = render(
      <AgentIntentSwapApprovalSheet
        sheet={sheetWith({ stage: { step: "failed", error: new Error("boom") }, onClose })}
      />,
    );

    await user.press(screen.getByText("Close"));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("should sign on the device while the approval is signed", () => {
    render(
      <AgentIntentSwapApprovalSheet
        sheet={sheetWith({
          isOpen: false,
          signing: { intent: {}, deviceInitializationInput: {} } as never,
        })}
      />,
    );

    expect(screen.getByTestId("device-intent-executor")).toBeTruthy();
    expect(screen.queryByTestId("approval-sheet-open")).toBeNull();
  });
});
