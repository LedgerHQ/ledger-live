import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Account from "./Account";
import type { AccountToolProps } from "../types";

const A = "uuid-a";
const B = "uuid-b";

const props = (): AccountToolProps => ({
  accounts: [
    { accountUUID: A, descriptor: "account:2:utxo:litecoin:a", name: "Litecoin 1" },
    { accountUUID: B, descriptor: "account:1:address:ethereum:0123456789abcdef0123:m/44h" },
  ],
  balance: {
    accounts: [
      {
        accountUUID: B,
        reading: false,
        readAt: 1,
        rows: [{ assetId: "ethereum", balance: "1 ETH", empty: false }],
      },
    ],
    onRead: jest.fn(),
    onReadAll: jest.fn(),
  },
  staking: { accounts: [], onRead: jest.fn(), onReadAll: jest.fn() },
  operation: {
    accounts: [],
    assetIds: [],
    fiat: "USD",
    onRead: jest.fn(),
    onReadMore: jest.fn(),
    onReadAll: jest.fn(),
    onReadAccount: jest.fn(),
  },
  balanceHistory: {
    ranges: ["day"],
    range: "day",
    onRangeChange: jest.fn(),
    accounts: [],
    onRead: jest.fn(),
    onReadAll: jest.fn(),
    fiat: "USD",
    countervalue: false,
    onCountervalueChange: jest.fn(),
  },
  receive: { accounts: [], onRead: jest.fn(), onReadAll: jest.fn() },
  existence: { accounts: [], onRead: jest.fn(), onReadAll: jest.fn() },
  gate: { accounts: [], onRead: jest.fn(), onReadAll: jest.fn(), onReadAsset: jest.fn() },
});

const operationWindow = (queryKey: string, readAt: number) => ({
  queryKey,
  label: queryKey,
  reading: false,
  readAt,
  hasMore: false,
  rows: [],
});

describe("Account", () => {
  it("labels each account by its name, its descriptor then its UUID", () => {
    render(<Account {...props()} />);
    expect(
      screen.getByRole("option", { name: "Litecoin 1 • account:2:utxo:litecoin:a • uuid-a" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("option", {
        name: "Account • account:1:address:ethereum:01234567....ef0123:m/44h • uuid-b",
      }),
    ).toBeInTheDocument();
  });

  it("shows a placeholder until the selected account is read", async () => {
    render(<Account {...props()} />);
    expect(screen.getAllByText("not fetched yet")).not.toHaveLength(0);
    expect(screen.queryByText("1 ETH")).toBeNull();
    await userEvent.selectOptions(screen.getByLabelText("Account"), B);
    expect(screen.getByText("1 ETH")).toBeVisible();
  });

  it("reads the selected account's operations with the inline options", async () => {
    const p = props();
    render(<Account {...p} />);
    await userEvent.clear(screen.getByLabelText("Limit"));
    await userEvent.type(screen.getByLabelText("Limit"), "5");
    const section = screen.getByText("operation").parentElement as HTMLElement;
    await userEvent.click(section.querySelector("button") as HTMLElement);
    expect(p.operation.onReadAccount).toHaveBeenCalledWith(A, { limit: 5 });
  });

  it("filters the operations on the one asset checked in balance, valued with the USD toggle", async () => {
    const base = props();
    const p: AccountToolProps = {
      ...base,
      balance: {
        ...base.balance,
        accounts: [
          {
            accountUUID: B,
            reading: false,
            readAt: 1,
            rows: [
              { assetId: "ethereum", balance: "1 ETH", empty: false },
              { assetId: "ethereum/erc20/usdc", balance: "2", empty: false },
            ],
          },
        ],
      },
      balanceHistory: { ...base.balanceHistory, countervalue: true },
    };
    render(<Account {...p} />);
    await userEvent.selectOptions(screen.getByLabelText("Account"), B);
    const [eth, usdc] = screen.getAllByRole("checkbox", { name: /^Use / });
    await userEvent.click(eth);
    await userEvent.click(usdc);
    expect(eth).not.toBeChecked();
    expect(usdc).toBeChecked();
    const section = screen.getByText("operation").parentElement as HTMLElement;
    await userEvent.click(section.querySelector("button") as HTMLElement);
    expect(p.operation.onReadAccount).toHaveBeenCalledWith(B, {
      limit: 20,
      filterAsset: "ethereum/erc20/usdc",
      countervalue: true,
    });
    await userEvent.click(usdc);
    await userEvent.click(screen.getByLabelText("With USD values"));
    expect(p.balanceHistory.onCountervalueChange).toHaveBeenCalledWith(false);
  });

  it("drops a checked asset the account no longer holds", async () => {
    const base = props();
    const p: AccountToolProps = {
      ...base,
      balance: {
        ...base.balance,
        accounts: [
          {
            accountUUID: B,
            reading: false,
            readAt: 1,
            rows: [
              { assetId: "ethereum", balance: "1 ETH", empty: false },
              { assetId: "ethereum/erc20/usdc", balance: "2", empty: false },
            ],
          },
        ],
      },
    };
    render(<Account {...p} />);
    await userEvent.selectOptions(screen.getByLabelText("Account"), B);
    await userEvent.click(screen.getByRole("checkbox", { name: /Use ethereum in/ }));
    await userEvent.selectOptions(screen.getByLabelText("Account"), A);
    expect(screen.queryByRole("checkbox", { name: /Use / })).toBeNull();
  });

  it("shows the error of an operation read that failed", () => {
    const base = props();
    const failed = { ...operationWindow("q", 1), readAt: undefined, error: "Error: down" };
    const p: AccountToolProps = {
      ...base,
      operation: { ...base.operation, accounts: [{ accountUUID: A, windows: [failed] }] },
    };
    render(<Account {...p} />);
    expect(screen.getByText("Error: down")).toBeVisible();
  });

  it("says so when there is no account", () => {
    render(<Account {...props()} accounts={[]} />);
    expect(screen.getByText("No account in the accounts slice.")).toBeVisible();
  });
});
