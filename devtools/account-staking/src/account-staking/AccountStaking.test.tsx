import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AccountStaking from "./AccountStaking";

describe("AccountStaking devtool", () => {
  it("renders summary, positions, redelegations and triggers read callbacks", async () => {
    const user = userEvent.setup();
    const onRead = jest.fn();
    const onReadAll = jest.fn();

    render(
      <AccountStaking
        accounts={[
          {
            accountUUID: "uuid-1",
            reading: false,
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
                pendingRewards: "0.1 SOL",
                actions: ["undelegate"],
              },
            ],
            redelegations: [],
          },
        ]}
        onRead={onRead}
        onReadAll={onReadAll}
      />,
    );

    expect(screen.getByText("1 account")).toBeInTheDocument();
    expect(screen.getByText("delegated 10 SOL")).toBeInTheDocument();
    expect(screen.getByText("Ledger by Figment")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Read" }));
    expect(onRead).toHaveBeenCalledWith("uuid-1");

    await user.click(screen.getByRole("button", { name: "Read all" }));
    expect(onReadAll).toHaveBeenCalledTimes(1);
  });

  it("renders an empty state when no accounts exist", () => {
    render(<AccountStaking accounts={[]} onRead={jest.fn()} onReadAll={jest.fn()} />);
    expect(screen.getByText("No account in the accounts slice.")).toBeInTheDocument();
  });
});
