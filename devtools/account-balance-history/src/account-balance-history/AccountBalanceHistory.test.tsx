import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AccountBalanceHistory from "./AccountBalanceHistory";
import type { AccountBalanceHistoryToolAccount } from "../types";

function makeAccount(
  overrides: Partial<AccountBalanceHistoryToolAccount> = {},
): AccountBalanceHistoryToolAccount {
  return { accountUUID: "uuid-1", reading: false, ...overrides };
}

const series = {
  assetId: "ethereum",
  pointCount: 3,
  lastBalance: "1.5 ETH",
  values: [0, 1, 1.5],
};

function renderTool(accounts: AccountBalanceHistoryToolAccount[]) {
  const onRead = jest.fn();
  const onReadAll = jest.fn();
  const onRangeChange = jest.fn();
  const onCountervalueChange = jest.fn();
  render(
    <AccountBalanceHistory
      ranges={["day", "week", "month"]}
      range="week"
      onRangeChange={onRangeChange}
      accounts={accounts}
      onRead={onRead}
      onReadAll={onReadAll}
      fiat="USD"
      countervalue={false}
      onCountervalueChange={onCountervalueChange}
    />,
  );
  return { onRead, onReadAll, onRangeChange, onCountervalueChange };
}

describe("AccountBalanceHistory", () => {
  afterEach(() => jest.clearAllMocks());

  it("counts the accounts and says when there is none", () => {
    renderTool([]);
    expect(screen.getByText("0 accounts")).toBeVisible();
    expect(screen.getByText("No account in the accounts slice.")).toBeVisible();
  });

  it("shows a placeholder before the first read", () => {
    renderTool([makeAccount()]);
    expect(screen.getByText("1 account")).toBeVisible();
    expect(screen.getByText("uuid-1")).toBeVisible();
    expect(screen.getByText("not fetched yet")).toBeVisible();
  });

  it("shows the series and the last error once read", () => {
    renderTool([
      makeAccount({
        sourceId: "full-sync",
        readAt: 0,
        error: "NetworkError: down",
        series: [series],
      }),
    ]);
    expect(screen.getByText("NetworkError: down")).toBeVisible();
    expect(screen.getByText("1.5 ETH")).toBeVisible();
    expect(screen.queryByText("not fetched yet")).not.toBeInTheDocument();
  });

  it("reads the clicked account, or all of them", async () => {
    const { onRead, onReadAll } = renderTool([
      makeAccount(),
      makeAccount({ accountUUID: "uuid-2" }),
    ]);
    await userEvent.click(screen.getAllByRole("button", { name: "Read" })[1]);
    expect(onRead).toHaveBeenCalledWith("uuid-2");
    await userEvent.click(screen.getByRole("button", { name: "Read all" }));
    expect(onReadAll).toHaveBeenCalledTimes(1);
  });

  it("selects the range", async () => {
    const { onRangeChange } = renderTool([]);
    expect(screen.getByRole("combobox")).toHaveValue("week");
    await userEvent.selectOptions(screen.getByRole("combobox"), "month");
    expect(onRangeChange).toHaveBeenCalledWith("month");
  });

  it("asks for the app's fiat when its checkbox is checked", async () => {
    const { onCountervalueChange } = renderTool([]);
    await userEvent.click(screen.getByRole("checkbox", { name: "USD" }));
    expect(onCountervalueChange).toHaveBeenCalledWith(true);
  });

  it("shows the valued last point", () => {
    renderTool([
      makeAccount({
        readAt: 0,
        series: [{ ...series, valuedCount: 2, lastCountervalue: "$4,500.00" }],
      }),
    ]);
    expect(screen.getByText("$4,500.00")).toBeVisible();
  });
});
