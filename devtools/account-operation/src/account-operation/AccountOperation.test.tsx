import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AccountOperation from "./AccountOperation";
import type { AccountOperationToolAccount, AccountOperationToolWindow } from "../types";

const row = {
  id: "ethereum-0xa-OUT",
  hash: "0xa",
  type: "OUT",
  assetId: "ethereum",
  value: "1 ETH",
  fee: "0.01 ETH",
  date: "2026-01-02T00:00:00.000Z",
  pending: false,
  failed: false,
  child: false,
};

function makeAccount(
  accountUUID: string,
  window: Partial<AccountOperationToolWindow> = {},
): AccountOperationToolAccount {
  return {
    accountUUID,
    windows: [{ queryKey: "", label: "default", reading: false, hasMore: false, ...window }],
  };
}

const readWindow = { readAt: 1, sourceId: "full-sync", rows: [row] };

function renderTool(accounts: AccountOperationToolAccount[]) {
  const props = {
    onRead: jest.fn(),
    onReadMore: jest.fn(),
    onReadAll: jest.fn(),
    onReadAccount: jest.fn(),
  };
  render(
    <AccountOperation
      accounts={accounts}
      assetIds={["ethereum", "ethereum/erc20/usd__coin"]}
      fiat="USD"
      {...props}
    />,
  );
  return props;
}

describe("AccountOperation", () => {
  beforeEach(() => jest.clearAllMocks());

  it("shows the account count and a placeholder before a read", () => {
    renderTool([makeAccount("uuid-1")]);
    expect(screen.getByText("1 account")).toBeVisible();
    expect(screen.getByText("uuid-1")).toBeVisible();
    expect(screen.getByText("not fetched yet")).toBeVisible();
  });

  it("says when the accounts slice is empty", () => {
    renderTool([]);
    expect(screen.getByText("No account in the accounts slice.")).toBeVisible();
  });

  it("shows the rows once read and the last error", async () => {
    renderTool([makeAccount("uuid-1", { ...readWindow, error: "NetworkError: down" })]);
    await userEvent.click(screen.getByRole("button", { name: /default/ }));
    expect(screen.getAllByText("NetworkError: down")[0]).toBeVisible();
    expect(screen.getByText("OUT")).toBeVisible();
    expect(screen.getByText("1 ETH")).toBeVisible();
  });

  it("reads the clicked account with the header options", async () => {
    const { onReadAccount } = renderTool([makeAccount("uuid-1"), makeAccount("uuid-2")]);
    await userEvent.type(screen.getByLabelText("Limit"), "50");
    await userEvent.click(screen.getAllByRole("button", { name: "Read" })[1]);
    expect(onReadAccount).toHaveBeenCalledWith("uuid-2", { limit: 50 });
  });

  it("reads the next page of a window", async () => {
    const { onReadMore } = renderTool([makeAccount("uuid-1", { ...readWindow, hasMore: true })]);
    await userEvent.click(screen.getByRole("button", { name: /default/ }));
    await userEvent.click(screen.getByRole("button", { name: "Read more" }));
    expect(onReadMore).toHaveBeenCalledWith("uuid-1", "");
  });

  it("reads every account on Read all with the header options", async () => {
    const { onReadAll } = renderTool([makeAccount("uuid-1")]);
    await userEvent.click(screen.getByRole("button", { name: "Read all" }));
    expect(onReadAll).toHaveBeenLastCalledWith({});
    await userEvent.type(screen.getByLabelText("Filter asset"), "ethereum/erc20/usd__coin");
    await userEvent.click(screen.getByRole("checkbox", { name: "USD" }));
    await userEvent.click(screen.getByRole("button", { name: "Read all" }));
    expect(onReadAll).toHaveBeenLastCalledWith({
      filterAsset: "ethereum/erc20/usd__coin",
      countervalue: true,
    });
  });
});
