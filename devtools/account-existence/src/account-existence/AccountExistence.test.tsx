import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AccountExistence from "./AccountExistence";
import type { AccountExistenceToolAccount } from "../types";

function makeAccount(
  overrides: Partial<AccountExistenceToolAccount> = {},
): AccountExistenceToolAccount {
  return { accountUUID: "uuid-1", reading: false, ...overrides };
}

function renderTool(accounts: AccountExistenceToolAccount[]) {
  const onRead = jest.fn();
  const onReadAll = jest.fn();
  render(<AccountExistence accounts={accounts} onRead={onRead} onReadAll={onReadAll} />);
  return { onRead, onReadAll };
}

describe("AccountExistence", () => {
  it("says when the accounts slice is empty", () => {
    renderTool([]);
    expect(screen.getByText("0 accounts")).toBeVisible();
    expect(screen.getByText("No account in the accounts slice.")).toBeVisible();
  });

  it("discloses the descriptor under the account UUID", async () => {
    renderTool([makeAccount({ descriptor: '{"type":"address"}' })]);
    expect(screen.getByText('{"type":"address"}')).not.toBeVisible();
    await userEvent.click(screen.getByText("uuid-1"));
    expect(screen.getByText('{"type":"address"}')).toBeVisible();
  });

  it("shows a placeholder before a read", () => {
    renderTool([makeAccount()]);
    expect(screen.getByText("1 account")).toBeVisible();
    expect(screen.getByText("not fetched yet")).toBeVisible();
  });

  it("shows whether the account was used after a read", () => {
    renderTool([makeAccount({ sourceId: "full-sync", readAt: 0, used: false })]);
    expect(screen.getByText("used: no")).toBeVisible();
    expect(screen.getByText(/^full-sync · /)).toBeVisible();
  });

  it("shows the error of a failed read", () => {
    renderTool([makeAccount({ error: "Error: down" })]);
    expect(screen.getByText("Error: down")).toBeVisible();
  });

  it("reads one account and all of them", async () => {
    const { onRead, onReadAll } = renderTool([makeAccount()]);
    await userEvent.click(screen.getByRole("button", { name: "Read" }));
    await userEvent.click(screen.getByRole("button", { name: "Read all" }));
    expect(onRead).toHaveBeenCalledWith("uuid-1");
    expect(onReadAll).toHaveBeenCalled();
  });

  it("does not read again an account being read", () => {
    renderTool([makeAccount({ reading: true, error: "Error: down" })]);
    expect(screen.getByText("reading…", { selector: "div" })).toBeVisible();
    expect(screen.queryByText("Error: down")).toBeNull();
    expect(screen.getByRole("button", { name: "Read" })).toBeDisabled();
  });
});
