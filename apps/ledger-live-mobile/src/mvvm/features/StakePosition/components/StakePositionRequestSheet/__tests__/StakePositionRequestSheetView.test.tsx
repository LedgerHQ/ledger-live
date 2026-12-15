import React from "react";
import { Text } from "react-native";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { ShownStakePositionRequest } from "@features/flow-stake-position";
import { render, screen } from "@tests/test-renderer";
import type { StakePositionSheetProps } from "../../../types";
import { StakePositionRequestSheetView } from "../StakePositionRequestSheetView";

const account = genAccount("stake-position-request-sheet-view", {
  currency: getCryptoCurrencyById("solana"),
  operationsSize: 0,
});
const request: ShownStakePositionRequest = {
  id: 7,
  origin: "account",
  accountId: account.id,
  positionId: "stake-account-address",
};

const FamilySheet = ({ request: shown, phase, isSyncing }: StakePositionSheetProps) => (
  <Text>{`family sheet ${shown.id} ${phase} ${isSyncing ? "syncing" : "synced"}`}</Text>
);

const viewModel = {
  request,
  phase: "open" as const,
  isSyncing: false,
  isAccountRemoved: false,
  onEarnMore: jest.fn(),
};

describe("StakePositionRequestSheetView", () => {
  it("should render the sheet of the family with the props of the request", () => {
    render(
      <StakePositionRequestSheetView
        {...viewModel}
        Sheet={FamilySheet}
        account={account}
        isSyncing
      />,
    );

    expect(screen.getByText("family sheet 7 open syncing")).toBeTruthy();
  });

  it("should render nothing when the family has no sheet", () => {
    render(<StakePositionRequestSheetView {...viewModel} Sheet={undefined} account={account} />);

    expect(screen.queryByText(/family sheet/)).toBeNull();
  });

  it("should render nothing when the account is not known", () => {
    render(
      <StakePositionRequestSheetView {...viewModel} Sheet={FamilySheet} account={undefined} />,
    );

    expect(screen.queryByText(/family sheet/)).toBeNull();
  });
});
