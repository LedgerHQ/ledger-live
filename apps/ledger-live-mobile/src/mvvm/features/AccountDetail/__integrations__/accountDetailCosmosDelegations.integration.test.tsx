import React from "react";
import BigNumber from "bignumber.js";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getAccountBridge } from "@ledgerhq/live-common/bridge/index";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { Account, StakingAccount } from "@ledgerhq/types-live";
import { render, screen, withFlagOverrides } from "@tests/test-renderer";
import type { BaseNavigatorStackParamList } from "~/components/RootNavigator/types/BaseNavigator";
import { BASE_NAVIGATOR_ID, ScreenName } from "~/const";
import type { State } from "~/reducers/types";
import AccountScreen from "../AccountScreen";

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

const Stack = createNativeStackNavigator<BaseNavigatorStackParamList, typeof BASE_NAVIGATOR_ID>();

function renderAccount() {
  return render(
    <Stack.Navigator id={BASE_NAVIGATOR_ID} screenOptions={{ headerShown: false }}>
      <Stack.Screen
        name={ScreenName.Account}
        component={AccountScreen}
        initialParams={{ accountId: cosmosAccount.id }}
      />
    </Stack.Navigator>,
    {
      overrideInitialState: (state: State): State => {
        const withFlag = withFlagOverrides({ accountDetail: { enabled: true } })(state);
        return { ...withFlag, accounts: { ...withFlag.accounts, active: [cosmosAccount] } };
      },
    },
  );
}

describe("AccountDetail Cosmos delegations", () => {
  beforeAll(async () => {
    await getAccountBridge(cosmosAccount);
  });

  it("opens the actions of a delegation from its row", async () => {
    const { user } = renderAccount();

    expect(await screen.findByTestId(DELEGATIONS)).toBeVisible();
    expect(screen.getByTestId(UNDELEGATIONS)).toBeVisible();
    expect(screen.getByTestId(BALANCES)).toBeVisible();

    await user.press(screen.getByTestId(`delegation-row-${VALIDATOR}`));

    expect(
      await screen.findByTestId(`delegation-row-${VALIDATOR}-action-redelegate`),
    ).toBeVisible();
    expect(screen.getByTestId(`delegation-row-${VALIDATOR}-action-undelegate`)).toBeVisible();
    expect(screen.getByTestId(`delegation-row-${VALIDATOR}-action-claim`)).toBeVisible();
  });
});
