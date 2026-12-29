import React from "react";
import { render, screen } from "tests/testSetup";
import type { TokenAccount } from "@ledgerhq/types-live";
import type { CosmosAccount } from "@ledgerhq/live-common/families/cosmos/types";
import { getCurrencyConfiguration } from "@ledgerhq/live-common/config/index";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import AccountDetailDelegations from ".";
import { useCosmosDelegationsViewModel } from "./useCosmosDelegationsViewModel";
import { useCosmosUndelegationsViewModel } from "./useCosmosUndelegationsViewModel";

jest.mock("./useCosmosDelegationsViewModel");
jest.mock("./useCosmosUndelegationsViewModel");
jest.mock("@ledgerhq/live-common/config/index", () => ({
  ...jest.requireActual("@ledgerhq/live-common/config/index"),
  getCurrencyConfiguration: jest.fn(),
}));
jest.mock("@features/flow-account-detail-delegations", () => ({
  AccountDelegations: ({ testID }: { testID: string }) => <div data-testid={testID} />,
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

    expect(screen.getByTestId("delegations")).toBeInTheDocument();
    expect(screen.getByTestId("undelegations")).toBeInTheDocument();
  });

  it("renders no undelegations section when there is nothing undelegating", () => {
    mockUndelegations.mockReturnValue(undefined);

    render(<AccountDetailDelegations account={cosmosAccount} />);

    expect(screen.queryByTestId("undelegations")).toBeNull();
  });

  it("renders nothing while the account has no staking resources yet", () => {
    const account = { type: "Account", currency: cosmosAccount.currency } as CosmosAccount;

    const { container } = render(<AccountDetailDelegations account={account} />);

    expect(container).toBeEmptyDOMElement();
  });

  it("renders nothing when the chain disables delegation", () => {
    jest.mocked(getCurrencyConfiguration).mockReturnValue({ disableDelegation: true } as never);

    const { container } = render(<AccountDetailDelegations account={cosmosAccount} />);

    expect(container).toBeEmptyDOMElement();
  });

  it("renders nothing for a token account", () => {
    const account = { type: "TokenAccount" } as TokenAccount;

    const { container } = render(<AccountDetailDelegations account={account} />);

    expect(container).toBeEmptyDOMElement();
  });
});
