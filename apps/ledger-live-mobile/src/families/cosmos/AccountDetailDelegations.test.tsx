import React from "react";
import { View } from "react-native";
import { render, screen } from "@tests/test-renderer";
import type { AccountLike } from "@ledgerhq/types-live";
import type { CosmosAccount } from "@ledgerhq/live-common/families/cosmos/types";
import { getCurrencyConfiguration } from "@ledgerhq/live-common/config/index";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import AccountDetailDelegations from "./AccountDetailDelegations";
import { useCosmosDelegationsViewModel } from "./useCosmosDelegationsViewModel";
import { useCosmosUndelegationsViewModel } from "./useCosmosUndelegationsViewModel";

jest.mock("./useCosmosDelegationsViewModel");
jest.mock("./useCosmosUndelegationsViewModel");
jest.mock("@ledgerhq/live-common/config/index", () => ({
  ...jest.requireActual("@ledgerhq/live-common/config/index"),
  getCurrencyConfiguration: jest.fn(),
}));
jest.mock("@features/flow-account-detail-delegations", () => ({
  AccountDelegations: ({ testID }: { testID: string }) => <View testID={testID} />,
}));

const mockDelegations = jest.mocked(useCosmosDelegationsViewModel);
const mockUndelegations = jest.mocked(useCosmosUndelegationsViewModel);
const cosmosAccount = {
  type: "Account",
  currency: getCryptoCurrencyById("cosmos"),
  stakingResources: {},
} as unknown as CosmosAccount;

type Props = ReturnType<typeof useCosmosDelegationsViewModel>;

describe("Cosmos AccountDetailDelegations", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(getCurrencyConfiguration).mockReturnValue({} as never);
    mockDelegations.mockReturnValue({ testID: "delegations" } as Props);
    mockUndelegations.mockReturnValue({ testID: "undelegations" } as Props);
  });

  it("renders the delegations and undelegations of a Cosmos account", () => {
    render(<AccountDetailDelegations account={cosmosAccount} />);

    expect(screen.getByTestId("delegations")).toBeVisible();
    expect(screen.getByTestId("undelegations")).toBeVisible();
  });

  it("renders nothing while the account has no staking resources yet", () => {
    render(<AccountDetailDelegations account={{ type: "Account" } as AccountLike} />);

    expect(screen.queryByTestId("delegations")).toBeNull();
    expect(mockDelegations).not.toHaveBeenCalled();
  });

  it("renders nothing when the chain disables delegation", () => {
    jest.mocked(getCurrencyConfiguration).mockReturnValue({ disableDelegation: true } as never);

    render(<AccountDetailDelegations account={cosmosAccount} />);

    expect(screen.queryByTestId("delegations")).toBeNull();
  });

  it("renders nothing for a token account", () => {
    render(<AccountDetailDelegations account={{ type: "TokenAccount" } as AccountLike} />);

    expect(screen.queryByTestId("delegations")).toBeNull();
  });
});
