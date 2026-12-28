import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AccountReceive from "./AccountReceive";
import type { AccountReceiveToolAccount } from "../types";

function makeAccount(
  overrides: Partial<AccountReceiveToolAccount> = {},
): AccountReceiveToolAccount {
  return { accountUUID: "uuid-1", reading: false, ...overrides };
}

function renderTool(accounts: AccountReceiveToolAccount[]) {
  const onRead = jest.fn();
  const onReadAll = jest.fn();
  render(<AccountReceive accounts={accounts} onRead={onRead} onReadAll={onReadAll} />);
  return { onRead, onReadAll };
}

describe("AccountReceive", () => {
  it("says when the accounts slice is empty", () => {
    renderTool([]);
    expect(screen.getByText("0 accounts")).toBeVisible();
    expect(screen.getByText("No account in the accounts slice.")).toBeVisible();
  });

  it("shows a placeholder before a read", () => {
    renderTool([makeAccount()]);
    expect(screen.getByText("1 account")).toBeVisible();
    expect(screen.getByText("not fetched yet")).toBeVisible();
  });

  it("shows the addresses and the device verification after a read", () => {
    renderTool([
      makeAccount({
        readAt: 0,
        receive: { address: "t1transparent", verification: "address at m/44h: abc" },
        shielded: { address: "u1shielded" },
      }),
    ]);
    expect(screen.getByText("t1transparent")).toBeVisible();
    expect(screen.getByText("address at m/44h: abc")).toBeVisible();
    expect(screen.getByText("u1shielded")).toBeVisible();
    expect(screen.getByText("no device verification")).toBeVisible();
  });

  it("shows the last error", () => {
    renderTool([makeAccount({ error: "NoAccountDataSourceError: none" })]);
    expect(screen.getByText("NoAccountDataSourceError: none")).toBeVisible();
  });

  it("reads one account or all accounts", async () => {
    const { onRead, onReadAll } = renderTool([makeAccount()]);
    await userEvent.click(screen.getByText("Read"));
    await userEvent.click(screen.getByText("Read all"));
    expect(onRead).toHaveBeenCalledWith("uuid-1");
    expect(onReadAll).toHaveBeenCalledTimes(1);
  });

  it("disables the read of an account being read", () => {
    renderTool([makeAccount({ reading: true })]);
    expect(screen.getAllByText("reading…")[0]).toBeVisible();
    expect(screen.getByText("Read")).toBeDisabled();
  });
});
