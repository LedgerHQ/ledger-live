import React from "react";
import BigNumber from "bignumber.js";
import { Route, Routes } from "react-router";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getAccountBridge } from "@ledgerhq/live-common/bridge/index";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { Account, StakingAccount } from "@ledgerhq/types-live";
import { render, screen, within, withFlagOverrides } from "tests/testSetup";
import { importLLDCoinFamily } from "~/renderer/families";
import { getAccountUrl } from "~/renderer/utils";
import AccountDetailRoute from "../AccountDetailRoute";

jest.mock("@ledgerhq/live-common/bridge/react/index", () => ({
  ...jest.requireActual("@ledgerhq/live-common/bridge/react/index"),
  SyncOneAccountOnMount: () => null,
}));

const DELEGATIONS = "account-detail-cosmos-delegations";
const UNDELEGATIONS = "account-detail-cosmos-undelegations";
const BALANCES = "account-detail-cosmos-balance-summary";
const VALIDATOR = "cosmosvaloper1test";

const cosmosAccount: Account & StakingAccount = {
  ...genAccount("account-detail-cosmos", {
    currency: getCryptoCurrencyById("cosmos"),
    operationsSize: 2,
  }),
  balance: new BigNumber(10_000_000),
  spendableBalance: new BigNumber(10_000_000),
  stakingResources: {
    delegations: [
      {
        validatorAddress: VALIDATOR,
        amount: new BigNumber(2_000_000),
        pendingRewards: new BigNumber(1_000),
        status: "bonded",
      },
    ],
    redelegations: [],
    unbondings: [
      {
        validatorAddress: VALIDATOR,
        amount: new BigNumber(1_000_000),
        completionDate: new Date(Date.now() + 86_400_000),
      },
    ],
    delegatedBalance: new BigNumber(2_000_000),
    pendingRewardsBalance: new BigNumber(1_000),
    unbondingBalance: new BigNumber(1_000_000),
  },
};

function renderAccount(enabled: boolean) {
  return render(
    <Routes>
      <Route path="/account/:id/*" element={<AccountDetailRoute />} />
    </Routes>,
    {
      initialRoute: getAccountUrl(cosmosAccount.id),
      initialState: {
        ...withFlagOverrides({ accountDetail: { enabled } }),
        accounts: [cosmosAccount],
      },
    },
  );
}

describe("AccountDetail Cosmos delegations", () => {
  beforeAll(async () => {
    await Promise.all([importLLDCoinFamily("cosmos"), getAccountBridge(cosmosAccount)]);
  });

  it("shows the delegations and undelegations with the row actions behind a gear button", async () => {
    const { user } = renderAccount(true);

    const delegations = await screen.findByTestId(DELEGATIONS);
    expect(screen.getByTestId(UNDELEGATIONS)).toBeVisible();
    expect(screen.getByTestId(BALANCES)).toBeVisible();

    await user.click(within(delegations).getByTestId(`delegation-row-${VALIDATOR}-actions`));

    expect(
      await screen.findByTestId(`delegation-row-${VALIDATOR}-action-redelegate`),
    ).toBeVisible();
    expect(screen.getByTestId(`delegation-row-${VALIDATOR}-action-undelegate`)).toBeVisible();
    expect(screen.getByTestId(`delegation-row-${VALIDATOR}-action-claim`)).toBeVisible();
  });
});
