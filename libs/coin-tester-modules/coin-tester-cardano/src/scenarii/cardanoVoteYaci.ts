import { cardanoDefaults } from "@ledgerhq/coin-cardano/config";
import {
  ABSTAIN_VOTE_TARGET,
  isSameVoteTarget,
  NO_CONFIDENCE_VOTE_TARGET,
  type VoteTarget,
} from "@ledgerhq/coin-cardano/logic/voteTarget";
import type { CardanoAccount, CardanoOperation, Transaction } from "@ledgerhq/coin-cardano/types";
import type { Scenario } from "@ledgerhq/coin-tester/main";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import BigNumber from "bignumber.js";
import {
  ACCOUNT_PATH,
  CARDANO_TESTNET,
  FRESH_ADDRESS_PATH,
  makeLegacyAccount,
  MOCK_ENDPOINTS,
  TUNING,
} from "../fixtures";
import { getLegacyBridges, TESTNET } from "../helpers";
import { buildSigner } from "../signer";
import { resetDevnet, topup } from "../yaci";
import type { YaciDRep } from "../yaciAdapter";
import {
  initYaciIndexer,
  registerAddress,
  resetRegisteredAddresses,
  retryStoreGet,
} from "../yaciIndexer";

const FUNDING_ADA = 1_000;

let closeIndexer: (() => void) | undefined;
let dRepTarget: VoteTarget = ABSTAIN_VOTE_TARGET;
const pendingOps: CardanoOperation[] = [];

/** The genesis DRep the devnet registers, so a DRep vote has a live target. */
async function activeDRep(): Promise<VoteTarget> {
  const dReps = await retryStoreGet<YaciDRep[]>("/governance-state/dreps?page=1&count=100");
  if (!dReps) throw new Error("The devnet store did not serve the DRep list");
  const dRep = dReps.find(d => d.status === "ACTIVE" && d.drep_type === "ADDR_KEYHASH");
  if (!dRep) throw new Error("The devnet has no active key-hash DRep");
  return { type: "drep", dRepId: dRep.drep_id };
}

function stakeKeyDeposit(account: CardanoAccount): BigNumber {
  return new BigNumber(account.cardanoResources.protocolParams.stakeKeyDeposit);
}

/**
 * Asserts that the synced vote delegation matches the pending op of the same tx, and that the
 * account delegation reports `target`. `paysDeposit` is true only for the first vote, which also
 * registers the stake key.
 */
function expectVote(target: VoteTarget, paysDeposit: boolean) {
  return (previousAccount: CardanoAccount, currentAccount: CardanoAccount) => {
    const pending = pendingOps[pendingOps.length - 1];
    const synced = currentAccount.operations.find(op => op.hash === pending.hash) as
      | CardanoOperation
      | undefined;
    expect(synced).toBeDefined();
    if (!synced) return;

    expect(synced.blockHeight).not.toBeNull();
    expect(synced.type).toBe("DELEGATE_VOTE");
    expect(synced.fee.toString()).toBe(pending.fee.toString());
    expect(synced.value.toString()).toBe(pending.value.toString());
    expect(synced.extra.deposit).toBe(pending.extra.deposit);
    expect(synced.extra.voteTarget).toEqual(pending.extra.voteTarget);
    expect(synced.extra.voteTarget).toEqual(target);

    const deposit = paysDeposit ? stakeKeyDeposit(previousAccount) : new BigNumber(0);
    expect(synced.extra.deposit !== undefined).toBe(paysDeposit);
    expect(synced.value.toString()).toBe(synced.fee.plus(deposit).toString());
    expect(currentAccount.balance.toString()).toBe(
      previousAccount.balance.minus(synced.value).toString(),
    );

    const { delegation } = currentAccount.cardanoResources;
    expect(delegation?.status).toBe(true);
    expect(delegation?.poolId).toBeUndefined();
    expect(isSameVoteTarget(target, delegation?.dRepHex)).toBe(true);
    if (target.type === "drep") expect(delegation?.dRepRetired).toBe(false);
  };
}

// Vote delegations against a real Yaci devnet. The apps ship Cardano on the legacy bridge, and only
// that bridge crafts a vote delegation, so this scenario runs the legacy strategy.
export const scenarioCardanoVoteYaci: Scenario<Transaction, CardanoAccount> = {
  name: "Cardano vote delegation (Yaci devnet)",

  setup: async () => {
    LiveConfig.setConfig({
      config_currency_cardano_testnet: {
        type: "object",
        default: {
          status: { type: "active" },
          name: "Cardano (Testnet)",
          unit: { name: "ada", code: "tADA", magnitude: 6 },
          // The legacy bridge refuses a fee above maxFeesError: keep the registered limits.
          maxFeesWarning: cardanoDefaults.cardano.maxFeesWarning,
          maxFeesError: cardanoDefaults.cardano.maxFeesError,
          ...TUNING,
          testnet: true,
          ...MOCK_ENDPOINTS,
        },
      },
    });

    await resetDevnet();
    pendingOps.length = 0;

    const { signer, accountBridge, currencyBridge } = await getLegacyBridges(TESTNET);
    const { publicKeyHex, chainCodeHex } = await signer.getPublicKey(ACCOUNT_PATH);
    const { address } = await (
      await buildSigner()
    ).getAddress(FRESH_ADDRESS_PATH, TESTNET.networkId);

    registerAddress(address, TESTNET.networkId);
    await topup(address, FUNDING_ADA);
    dRepTarget = await activeDRep();

    // Start MSW only after the devnet admin and faucet calls: see the native send scenario.
    closeIndexer = initYaciIndexer();

    return {
      accountBridge,
      currencyBridge,
      account: makeLegacyAccount(`${publicKeyHex}${chainCodeHex}`, address, CARDANO_TESTNET),
      retryLimit: 20,
      retryInterval: 2_000,
    };
  },

  beforeAll: account => {
    expect(account.balance.gt(0)).toBe(true);
    expect(account.operations.some(op => op.type === "IN")).toBe(true);
    expect(account.cardanoResources.delegation?.status).toBe(false);
  },

  mockIndexer: async (_account, optimistic) => {
    pendingOps.push(optimistic as CardanoOperation);
  },

  getTransactions: () => [
    {
      name: "Register the stake key and delegate votes to a DRep",
      mode: "voteDelegate",
      voteTarget: dRepTarget,
      expect: expectVote(dRepTarget, true),
    },
    {
      name: "Change the vote delegation to Abstain",
      mode: "voteDelegate",
      voteTarget: ABSTAIN_VOTE_TARGET,
      expect: expectVote(ABSTAIN_VOTE_TARGET, false),
    },
    {
      name: "Change the vote delegation to No Confidence",
      mode: "voteDelegate",
      voteTarget: NO_CONFIDENCE_VOTE_TARGET,
      expect: expectVote(NO_CONFIDENCE_VOTE_TARGET, false),
    },
  ],

  afterAll: account => {
    const votes = account.operations.filter(op => op.type === "DELEGATE_VOTE");
    expect(votes).toHaveLength(pendingOps.length);
    for (const pending of pendingOps) {
      const synced = votes.find(op => op.hash === pending.hash) as CardanoOperation | undefined;
      expect(synced?.fee.toString()).toBe(pending.fee.toString());
      expect(synced?.extra.deposit).toBe(pending.extra.deposit);
      expect(synced?.extra.voteTarget).toEqual(pending.extra.voteTarget);
    }
    expect(votes.filter(op => (op as CardanoOperation).extra.deposit)).toHaveLength(1);
    expect(account.operations).toHaveLength(1 + pendingOps.length);
    expect(
      isSameVoteTarget(NO_CONFIDENCE_VOTE_TARGET, account.cardanoResources.delegation?.dRepHex),
    ).toBe(true);
  },

  teardown: () => {
    closeIndexer?.();
    resetRegisteredAddresses();
  },
};
