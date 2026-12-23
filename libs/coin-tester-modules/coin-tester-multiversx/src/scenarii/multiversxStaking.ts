import BigNumber from "bignumber.js";
import type { Scenario, ScenarioTransaction } from "@ledgerhq/coin-tester/main";
import type { BridgeStrategy } from "@ledgerhq/coin-tester/types";
import type { Account, Operation } from "@ledgerhq/types-live";
import type { GenericTransaction } from "@ledgerhq/live-common/bridge/generic-coin-framework/types";
import type { MultiversXAccount } from "@ledgerhq/coin-multiversx/types";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import { getCryptoCurrencyById } from "@ledgerhq/ledger-wallet-framework/currencies";
import { buildSigner } from "../signer";
import { getBridges } from "../helpers";
import { initMswHandlers, resetIndexer, setDelegationContract } from "../indexer";
import {
  advanceToEpoch,
  fundAccount,
  killChainSimulator,
  spawnChainSimulator,
} from "../chainSimulator";
import { UNBOND_PERIOD_IN_EPOCHS, createDelegationContract, getCurrentEpoch } from "../delegation";
import {
  INITIAL_EGLD_FUNDING,
  MULTIVERSX_API_URL,
  MULTIVERSX_DELEGATION_API_URL,
  makeAccount,
} from "../fixtures";

global.console = require("console");
jest.setTimeout(1_000_000);

type MultiversXScenarioTransaction = ScenarioTransaction<GenericTransaction, Account>;

interface StakedPosition {
  active: BigNumber;
  unbonding: { amount: string; withdrawable: boolean }[];
}

const DERIVATION_PATH = "44'/508'/0'/0'/0'";
const MULTIVERSX = getCryptoCurrencyById("elrond");
const ONE_EGLD = new BigNumber("1000000000000000000");
const DELEGATED_AMOUNT = ONE_EGLD.times(10);
const UNDELEGATED_AMOUNT = ONE_EGLD.times(4);

let delegationContract = "";
let closeMSW: (() => void) | null = null;

let nextStep = 0;
const CLAIM_STEP = 1;
const COMPOUND_STEP = 2;
const WITHDRAW_STEP = 4;

function getLockedAmount(account: Account) {
  return account.balance.minus(account.spendableBalance);
}

function getStakingAmount(operation: Operation) {
  return new BigNumber((operation.extra as { amount: BigNumber.Value }).amount);
}

function getStakedPosition(account: Account): StakedPosition {
  const delegation = (account as MultiversXAccount).multiversxResources.delegations.find(
    d => d.contract === delegationContract,
  );

  return {
    active: new BigNumber(delegation?.userActiveStake ?? 0),
    unbonding: (delegation?.userUndelegatedList ?? []).map(undelegation => {
      return { amount: undelegation.amount, withdrawable: undelegation.seconds <= 0 };
    }),
  };
}

// Legacy only: coin-multiversx `getBalance` gives the generic account a locked total, no positions.
function expectStakedPosition({
  strategy,
  previousAccount,
  currentAccount,
  next,
}: {
  strategy: BridgeStrategy;
  previousAccount: Account;
  currentAccount: Account;
  next: (position: StakedPosition) => StakedPosition;
}): void {
  if (strategy !== "legacy") return;

  expect(getStakedPosition(currentAccount)).toEqual(next(getStakedPosition(previousAccount)));
}

// Rewards accrue into `balance` every epoch, so exact deltas are checked on `spendableBalance`.
function makeScenarioTransactions(strategy: BridgeStrategy): MultiversXScenarioTransaction[] {
  return [
    {
      name: "Delegate 10 EGLD",
      mode: "delegate",
      recipient: delegationContract,
      amount: DELEGATED_AMOUNT,
      expect: (previousAccount, currentAccount) => {
        const [latestOperation] = currentAccount.operations;
        expect(latestOperation.type).toBe("DELEGATE");
        expect(latestOperation.hasFailed).toBe(false);
        expect(latestOperation.value).toEqual(latestOperation.fee);
        expect(currentAccount.balance).toEqual(previousAccount.balance.minus(latestOperation.fee));

        expect(currentAccount.spendableBalance).toEqual(
          previousAccount.spendableBalance.minus(DELEGATED_AMOUNT).minus(latestOperation.fee),
        );

        expect(getStakingAmount(latestOperation)).toEqual(DELEGATED_AMOUNT);
        expect(getLockedAmount(currentAccount)).toEqual(DELEGATED_AMOUNT);

        expectStakedPosition({
          strategy,
          previousAccount,
          currentAccount,
          next: () => ({ active: DELEGATED_AMOUNT, unbonding: [] }),
        });
      },
    },
    {
      name: "Claim rewards",
      mode: "claimReward",
      recipient: delegationContract,
      amount: new BigNumber(0),
      expect: (previousAccount, currentAccount) => {
        const [latestOperation] = currentAccount.operations;
        expect(latestOperation.type).toBe("REWARD");
        expect(latestOperation.hasFailed).toBe(false);
        const reward = getLockedAmount(previousAccount).minus(DELEGATED_AMOUNT);
        expect(reward.gt(0)).toBe(true);
        expect(getStakingAmount(latestOperation)).toEqual(reward);
        expect(latestOperation.value).toEqual(reward.minus(latestOperation.fee));

        expect(currentAccount.spendableBalance).toEqual(
          previousAccount.spendableBalance.plus(latestOperation.value),
        );

        expectStakedPosition({
          strategy,
          previousAccount,
          currentAccount,
          next: position => position,
        });
      },
    },
    {
      name: "Compound rewards",
      mode: "compoundReward",
      recipient: delegationContract,
      amount: new BigNumber(0),
      expect: (previousAccount, currentAccount) => {
        const [latestOperation] = currentAccount.operations;
        expect(latestOperation.type).toBe("DELEGATE");
        expect(latestOperation.hasFailed).toBe(false);
        expect(latestOperation.value).toEqual(latestOperation.fee);

        expect(currentAccount.spendableBalance).toEqual(
          previousAccount.spendableBalance.minus(latestOperation.fee),
        );

        const reward = getLockedAmount(previousAccount).minus(DELEGATED_AMOUNT);
        expect(reward.gt(0)).toBe(true);
        expect(getStakingAmount(latestOperation)).toEqual(reward);

        expectStakedPosition({
          strategy,
          previousAccount,
          currentAccount,
          next: position => ({ active: position.active.plus(reward), unbonding: [] }),
        });
      },
    },
    {
      name: "Undelegate 4 EGLD",
      mode: "undelegate",
      recipient: delegationContract,
      amount: UNDELEGATED_AMOUNT,
      expect: (previousAccount, currentAccount) => {
        const [latestOperation] = currentAccount.operations;
        expect(latestOperation.type).toBe("UNDELEGATE");
        expect(latestOperation.hasFailed).toBe(false);
        expect(latestOperation.value).toEqual(latestOperation.fee);

        expect(currentAccount.spendableBalance).toEqual(
          previousAccount.spendableBalance.minus(latestOperation.fee),
        );

        expect(getStakingAmount(latestOperation)).toEqual(UNDELEGATED_AMOUNT);

        expectStakedPosition({
          strategy,
          previousAccount,
          currentAccount,
          next: position => {
            return {
              active: position.active.minus(UNDELEGATED_AMOUNT),
              unbonding: [{ amount: UNDELEGATED_AMOUNT.toFixed(), withdrawable: false }],
            };
          },
        });
      },
    },
    {
      name: "Withdraw once unbonded",
      mode: "withdraw",
      recipient: delegationContract,
      amount: new BigNumber(0),
      expect: (previousAccount, currentAccount) => {
        const [latestOperation] = currentAccount.operations;
        expect(latestOperation.type).toBe("WITHDRAW_UNBONDED");
        expect(latestOperation.hasFailed).toBe(false);

        expect(currentAccount.spendableBalance).toEqual(
          previousAccount.spendableBalance.plus(UNDELEGATED_AMOUNT).minus(latestOperation.fee),
        );

        expect(getStakingAmount(latestOperation)).toEqual(UNDELEGATED_AMOUNT);

        expectStakedPosition({
          strategy,
          previousAccount,
          currentAccount,
          next: position => ({ active: position.active, unbonding: [] }),
        });
      },
    },
  ];
}

export const scenarioMultiversxStaking: Scenario<GenericTransaction, Account> = {
  name: "Ledger Live MultiversX Staking",
  getTransactions: (_address, strategy) => makeScenarioTransactions(strategy),
  setup: async strategy => {
    LiveConfig.setConfig({
      config_currency_elrond: {
        type: "object" as const,
        default: {
          status: { type: "active" },
          name: "MultiversX",
          unit: { name: "EGLD", code: "EGLD", magnitude: 18 },
          apiEndpoint: MULTIVERSX_API_URL,
          delegationApiEndpoint: MULTIVERSX_DELEGATION_API_URL,
        },
      },
    });

    resetIndexer();
    nextStep = 0;
    await spawnChainSimulator();

    delegationContract = await createDelegationContract();
    setDelegationContract(delegationContract);

    const signer = await buildSigner();
    const bridges = await getBridges(strategy, signer);
    const wallet = await bridges.getAddress("", { path: DERIVATION_PATH, currency: MULTIVERSX });
    await fundAccount(wallet.address, INITIAL_EGLD_FUNDING);

    closeMSW = initMswHandlers();

    return {
      account: makeAccount(wallet.address),
      accountBridge: bridges.accountBridge,
      currencyBridge: bridges.currencyBridge,
    };
  },
  beforeEach: async () => {
    if (nextStep === CLAIM_STEP || nextStep === COMPOUND_STEP) {
      const epoch = await getCurrentEpoch();
      await advanceToEpoch(epoch + 1);
    }

    if (nextStep === WITHDRAW_STEP) {
      const epoch = await getCurrentEpoch();
      await advanceToEpoch(epoch + UNBOND_PERIOD_IN_EPOCHS);
    }

    nextStep += 1;
  },
  beforeAll: account => {
    expect(account.balance.toFixed()).toEqual(INITIAL_EGLD_FUNDING);
    expect(account.operations.length).toEqual(0);
  },
  afterAll: account => {
    expect(account.operations.map(operation => operation.type)).toEqual([
      "WITHDRAW_UNBONDED",
      "UNDELEGATE",
      "DELEGATE",
      "REWARD",
      "DELEGATE",
    ]);
  },
  teardown: async () => {
    closeMSW?.();
    closeMSW = null;
    resetIndexer();
    await killChainSimulator();
  },
};
