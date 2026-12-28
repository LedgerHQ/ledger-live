import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AccountGate from "./AccountGate";
import type { AccountGateToolAccount } from "../types";

function makeAccount(overrides: Partial<AccountGateToolAccount> = {}): AccountGateToolAccount {
  return { accountUUID: "uuid-1", reading: false, assets: [], ...overrides };
}

function renderTool(accounts: AccountGateToolAccount[]) {
  const onRead = jest.fn();
  const onReadAll = jest.fn();
  const onReadAsset = jest.fn();
  render(
    <AccountGate
      accounts={accounts}
      onRead={onRead}
      onReadAll={onReadAll}
      onReadAsset={onReadAsset}
    />,
  );
  return { onRead, onReadAll, onReadAsset };
}

describe("AccountGate", () => {
  it("says when the accounts slice is empty", () => {
    renderTool([]);
    expect(screen.getByText("0 accounts")).toBeVisible();
    expect(screen.getByText("No account in the accounts slice.")).toBeVisible();
  });

  it("shows the placeholder before a read", () => {
    renderTool([makeAccount()]);
    expect(screen.getByText("1 account")).toBeVisible();
    expect(screen.getByText("not fetched yet")).toBeVisible();
  });

  it("shows the gates, the asset reads and their error after a read", () => {
    renderTool([
      makeAccount({
        readAt: 0,
        gate: "none",
        sendGate: "onboarding",
        assets: [
          { assetId: "stellar/asset/usdc", reading: false, readAt: 0, receiveGate: "trustline" },
          { assetId: "stellar/asset/bad", reading: false, error: "Error: not a token" },
        ],
      }),
    ]);
    expect(screen.getByText("send: onboarding")).toBeVisible();
    expect(screen.getByText("stellar/asset/usdc")).toBeVisible();
    expect(screen.getByText("receive: trustline")).toBeVisible();
    expect(screen.getByText("Error: not a token")).toBeVisible();
    expect(screen.queryByText("not fetched yet")).toBeNull();
  });

  it("shows an asset read although the account itself was never read", () => {
    renderTool([
      makeAccount({
        assets: [{ assetId: "ethereum", reading: false, readAt: 1, gate: "none" }],
      }),
    ]);
    expect(screen.queryByText("not fetched yet")).toBeNull();
    expect(screen.getByText("ethereum")).toBeVisible();
  });

  it("shows an account read error", () => {
    renderTool([makeAccount({ error: "Error: down" })]);
    expect(screen.getByText("Error: down")).toBeVisible();
  });

  it("reads one account, all of them, and an asset typed in", async () => {
    const { onRead, onReadAll, onReadAsset } = renderTool([makeAccount()]);
    await userEvent.click(screen.getByRole("button", { name: "Read" }));
    await userEvent.click(screen.getByRole("button", { name: "Read all" }));
    await userEvent.type(screen.getByLabelText("Asset id"), " ethereum/erc20/usd__coin ");
    await userEvent.click(screen.getByRole("button", { name: "Read asset" }));
    expect(onRead).toHaveBeenCalledWith("uuid-1");
    expect(onReadAll).toHaveBeenCalled();
    expect(onReadAsset).toHaveBeenCalledWith("uuid-1", "ethereum/erc20/usd__coin");
  });

  it("asks no asset for an empty id", async () => {
    const { onReadAsset } = renderTool([makeAccount()]);
    await userEvent.click(screen.getByRole("button", { name: "Read asset" }));
    expect(onReadAsset).not.toHaveBeenCalled();
  });
});
