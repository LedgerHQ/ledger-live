import React from "react";
import BigNumber from "bignumber.js";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getAccountBridge } from "@ledgerhq/live-common/bridge/index";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { Account } from "@ledgerhq/types-live";
import { render, screen, withFlagOverrides } from "@tests/test-renderer";
import type { BaseNavigatorStackParamList } from "~/components/RootNavigator/types/BaseNavigator";
import { BASE_NAVIGATOR_ID, ScreenName } from "~/const";
import type { State } from "~/reducers/types";
import AccountScreen from "../AccountScreen";

const NOMINATIONS = "account-detail-polkadot-nominations";
const BALANCES = "account-detail-polkadot-balance-summary";
const VALIDATOR = "1pvalidatoraddress";

jest.mock("@ledgerhq/live-common/families/polkadot/react", () => ({
  ...jest.requireActual("@ledgerhq/live-common/families/polkadot/react"),
  usePolkadotPreloadData: () => ({
    validators: [{ address: "1pvalidatoraddress", identity: "Validator One" }],
    staking: { electionClosed: true },
    minimumBondBalance: "0",
  }),
  usePolkadotStakingProgress: () => ({ electionClosed: true }),
  usePolkadotMinimumBondBalance: () => new (jest.requireActual("bignumber.js").default)(0),
}));

const polkadotAccount = {
  ...genAccount("account-detail-polkadot", {
    currency: getCryptoCurrencyById("polkadot"),
    operationsSize: 2,
  }),
  balance: new BigNumber(1_000_000_000_000),
  spendableBalance: new BigNumber(500_000_000_000),
  polkadotResources: {
    controller: null,
    stash: null,
    nonce: 0,
    numSlashingSpans: 0,
    lockedBalance: new BigNumber(400_000_000_000),
    unlockingBalance: new BigNumber(0),
    unlockedBalance: new BigNumber(0),
    nominations: [{ address: VALIDATOR, status: "active", value: new BigNumber(1_000_000_000) }],
    unlockings: [],
  },
};

const Stack = createNativeStackNavigator<BaseNavigatorStackParamList, typeof BASE_NAVIGATOR_ID>();

function renderAccount() {
  return render(
    <Stack.Navigator id={BASE_NAVIGATOR_ID} screenOptions={{ headerShown: false }}>
      <Stack.Screen
        name={ScreenName.Account}
        component={AccountScreen}
        initialParams={{ accountId: polkadotAccount.id }}
      />
    </Stack.Navigator>,
    {
      overrideInitialState: (state: State): State => {
        const withFlag = withFlagOverrides({ accountDetail: { enabled: true } })(state);
        return { ...withFlag, accounts: { ...withFlag.accounts, active: [polkadotAccount] } };
      },
    },
  );
}

describe("AccountDetail Polkadot nominations", () => {
  beforeAll(async () => {
    await getAccountBridge(polkadotAccount);
  });

  it("opens the details of a nomination from its row", async () => {
    const { user } = renderAccount();

    expect(await screen.findByTestId(NOMINATIONS)).toBeVisible();
    expect(screen.getByTestId(BALANCES)).toBeVisible();

    await user.press(screen.getByTestId(`delegation-row-${VALIDATOR}`));

    expect(await screen.findByTestId(`delegation-row-${VALIDATOR}-open-validator`)).toBeVisible();
  });
});
