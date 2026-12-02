/**
 * @jest-environment jsdom
 */
import React from "react";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { render, screen } from "tests/testSetup";
import { createMockAccount } from "../../../Recipient/__integrations__/__fixtures__/accounts";
import { NetworkFeesMenu } from "../Fees/NetworkFeesMenu";

const mockTronAccount = createMockAccount({ currency: getCryptoCurrencyById("tron") });
jest.mock("../../../../context/SendFlowContext", () => ({
  useSendFlowData: () => ({
    state: {
      account: { account: mockTronAccount, parentAccount: null },
      transaction: { transaction: { family: "tron" }, status: null },
    },
  }),
}));

const baseProps: React.ComponentProps<typeof NetworkFeesMenu> = {
  display: {
    label: "Network fees",
    value: "6.43 TRX",
    secondaryValue: null,
    strategyLabel: "Medium",
  },
  feeSelector: {
    options: [
      {
        id: "medium",
        kind: "preset",
        label: "Medium",
        sublabel: null,
        selected: true,
        onSelect: jest.fn(),
      },
    ],
    selectedId: "medium",
    canOpen: true,
  },
  sponsoredNudge: { available: true, selected: false, label: "Pay in USDT", onOpen: jest.fn() },
  sponsoredFee: null,
};

describe("NetworkFeesMenu eligibility states", () => {
  it("allowed: opens the fee payment step from the fee value and shows the nudge", () => {
    render(<NetworkFeesMenu {...baseProps} />);

    expect(screen.getByTestId("send-fee-payment-entry")).toBeVisible();
    expect(screen.getByTestId("send-sponsored-fee-nudge")).toHaveTextContent("Pay in USDT");
    expect(screen.queryByTestId("send-network-fees-spinner")).toBeNull();
  });

  it("allowed without a nudge: keeps the strategy menu trigger", () => {
    render(
      <NetworkFeesMenu
        {...baseProps}
        sponsoredNudge={{ ...baseProps.sponsoredNudge!, available: false }}
      />,
    );

    expect(screen.getByTestId("send-network-fees-menu-trigger")).toBeVisible();
    expect(screen.queryByTestId("send-network-fees-spinner")).toBeNull();
  });

  it("pending: shows a spinner on the row and offers no way to open the fee menu", () => {
    render(
      <NetworkFeesMenu
        {...baseProps}
        feeSelector={{ ...baseProps.feeSelector, canOpen: false }}
        sponsoredNudge={{ ...baseProps.sponsoredNudge!, available: false }}
        feesPending
      />,
    );

    expect(screen.getByTestId("send-network-fees-spinner")).toBeVisible();
    expect(screen.queryByTestId("send-network-fees-menu-trigger")).toBeNull();
    expect(screen.queryByTestId("send-fee-payment-entry")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("blocked: shows the static value with no nudge, no spinner and nothing clickable", () => {
    render(
      <NetworkFeesMenu
        {...baseProps}
        feeSelector={{ ...baseProps.feeSelector, canOpen: false }}
        sponsoredNudge={{ ...baseProps.sponsoredNudge!, available: false }}
      />,
    );

    expect(screen.getByTestId("send-network-fees-row")).toHaveTextContent("6.43 TRX");
    expect(screen.queryByTestId("send-sponsored-fee-nudge")).toBeNull();
    expect(screen.queryByTestId("send-network-fees-spinner")).toBeNull();
    expect(screen.queryByTestId("send-network-fees-menu-trigger")).toBeNull();
    expect(screen.queryByTestId("send-fee-payment-entry")).toBeNull();
  });
});
