import React from "react";
import BigNumber from "bignumber.js";
import type { Account } from "@ledgerhq/types-live";
import { HttpResponse, http, server } from "@tests/server";
import { render, screen } from "@tests/test-renderer";
import type { Transaction, TransactionStatus } from "@ledgerhq/live-common/families/xrp/types";
import { SendAmountFooterRow } from "../SendAmountFooterRow";
import {
  XRP_ACCOUNT,
  XRP_ACCOUNT_WITH_TOKEN,
  XRP_IOU_TOKEN_ACCOUNT,
} from "../../__mocks__/account.mock";

const mockCalculateCountervalue = jest.fn();
jest.mock("@features/platform-market-countervalues", () => ({
  ...jest.requireActual("@features/platform-market-countervalues"),
  useCalculateCountervalueCallback: () => mockCalculateCountervalue,
}));

const XRPL_TESTNET_NODE = "https://s.altnet.rippletest.net:51234";

function mockTransferRate(transferRate?: number) {
  server.use(
    http.post(XRPL_TESTNET_NODE, () => {
      const node = { LedgerEntryType: "AccountRoot", Flags: 0, TransferRate: transferRate };

      return HttpResponse.json({ result: { node, account_data: node, status: "success" } });
    }),
  );
}

// coin-xrp caches each issuer's account root: a test that reads a fee needs its own issuer
function makeAccountWithIssuer(contractAddress: string): Account {
  const tokenAccount = {
    ...XRP_IOU_TOKEN_ACCOUNT,
    token: { ...XRP_IOU_TOKEN_ACCOUNT.token, contractAddress },
  };

  return { ...XRP_ACCOUNT, subAccounts: [tokenAccount] };
}

const xrpTransaction = {
  family: "xrp",
  amount: new BigNumber(100),
  recipient: "rRecipient",
} as Transaction;
const tokenTransaction = { ...xrpTransaction, subAccountId: XRP_IOU_TOKEN_ACCOUNT.id };

const makeStatus = (totalSpent: number) =>
  ({
    errors: {},
    warnings: {},
    estimatedFees: new BigNumber(12),
    amount: new BigNumber(100),
    totalSpent: new BigNumber(totalSpent),
  }) as TransactionStatus;

describe("xrp SendAmountFooterRow", () => {
  beforeEach(() => {
    mockCalculateCountervalue.mockReturnValue(null);
    mockTransferRate();
  });

  it("shows a placeholder while the issuer fee of the amount is computing", async () => {
    mockTransferRate(1_010_000_000);

    render(
      <SendAmountFooterRow
        account={makeAccountWithIssuer("rHb9CJAWyB4rj91VRWn96DkukG4bwdtyTh")}
        transaction={tokenTransaction}
        status={makeStatus(100)}
        bridgePending
      />,
    );

    const feeLoading = await screen.findByTestId("xrp-send-issuer-fee-loading");
    expect(feeLoading).toBeVisible();
    expect(screen.getByText("Issuer fee")).toBeVisible();
  });

  it("shows the issuer fee in the token's unit", () => {
    render(
      <SendAmountFooterRow
        account={XRP_ACCOUNT_WITH_TOKEN}
        transaction={tokenTransaction}
        status={makeStatus(102)}
      />,
    );

    expect(screen.getByText("Issuer fee")).toBeVisible();
    expect(screen.getByTestId("xrp-send-issuer-fee-value")).toHaveTextContent("2 RLUSD");
  });

  it("shows the countervalue first and the token amount next to it", () => {
    mockCalculateCountervalue.mockReturnValue(new BigNumber(150));

    render(
      <SendAmountFooterRow
        account={XRP_ACCOUNT_WITH_TOKEN}
        transaction={tokenTransaction}
        status={makeStatus(102)}
      />,
    );

    expect(screen.getByTestId("xrp-send-issuer-fee-value")).toHaveTextContent(/1\.50/);
    expect(screen.getByTestId("xrp-send-issuer-fee-secondary-value")).toHaveTextContent("2 RLUSD");
  });

  it("shows nothing when the token has no issuer fee", () => {
    render(
      <SendAmountFooterRow
        account={XRP_ACCOUNT_WITH_TOKEN}
        transaction={tokenTransaction}
        status={makeStatus(100)}
      />,
    );

    expect(screen.queryByTestId("xrp-send-issuer-fee-row")).toBeNull();
  });

  it("shows nothing on an XRP send, whose extra spending is the network fee", () => {
    render(
      <SendAmountFooterRow
        account={XRP_ACCOUNT}
        transaction={xrpTransaction}
        status={makeStatus(112)}
      />,
    );

    expect(screen.queryByTestId("xrp-send-issuer-fee-row")).toBeNull();
  });
});
