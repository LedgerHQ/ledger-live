import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AccountStaking from "./AccountStaking";
import type { AccountStakingToolAccount } from "../types";

const unread: AccountStakingToolAccount = { accountUUID: "uuid-1", reading: false };
const read: AccountStakingToolAccount = {
  ...unread,
  sourceId: "full-sync",
  readAt: 1_700_000_000_000,
  summary: {
    delegated: "10 SOL",
    activating: "0 SOL",
    unbonding: "2 SOL",
    withdrawable: "0 SOL",
    inactive: "0 SOL",
    pendingRewards: "0.1 SOL",
  },
  positions: [
    {
      id: "pos-1",
      assetId: "solana",
      validator: "Ledger by Figment",
      state: "active",
      amount: "10 SOL",
      actions: ["undelegate"],
    },
  ],
  redelegations: [],
};

describe("AccountStaking devtool", () => {
  beforeEach(() => jest.clearAllMocks());

  it("shows a placeholder before a read and calls the read callbacks", async () => {
    const user = userEvent.setup();
    const onRead = jest.fn();
    const onReadAll = jest.fn();
    render(<AccountStaking accounts={[unread]} onRead={onRead} onReadAll={onReadAll} />);

    expect(screen.getByText("1 account")).toBeVisible();
    expect(screen.getByText("not fetched yet")).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Read" }));
    expect(onRead).toHaveBeenCalledWith("uuid-1");
    await user.click(screen.getByRole("button", { name: "Read all" }));
    expect(onReadAll).toHaveBeenCalledTimes(1);
  });

  it("shows the staking data once read", () => {
    render(<AccountStaking accounts={[read]} onRead={jest.fn()} onReadAll={jest.fn()} />);
    expect(screen.getByText("delegated 10 SOL")).toBeVisible();
    expect(screen.getByText("Ledger by Figment")).toBeVisible();
  });

  it("shows the error of a read", () => {
    render(
      <AccountStaking
        accounts={[{ ...unread, error: "boom" }]}
        onRead={jest.fn()}
        onReadAll={jest.fn()}
      />,
    );
    expect(screen.getByText("boom")).toBeVisible();
  });

  it("renders an empty state when no accounts exist", () => {
    render(<AccountStaking accounts={[]} onRead={jest.fn()} onReadAll={jest.fn()} />);
    expect(screen.getByText("No account in the accounts slice.")).toBeVisible();
  });
});
