import BigNumber from "bignumber.js";
import type {
  Transaction as ZcashTransaction,
  ZcashAccount,
} from "@ledgerhq/coin-zcash/types/bridge";
import { LEGACY_MARGINAL_FEE, computeZip317Fee } from "@ledgerhq/coin-zcash/logic/coin-selection";
import { parsePczt } from "@ledgerhq/zcash-utils";
import type { SignOperationEvent, SignedOperation } from "@ledgerhq/types-live";
import { assertTransparentBalanceDelta } from "./assert";
import { createBridgeSetup } from "./bridgeSetup";
import {
  generateBlocks,
  generateBlocksToAddress,
  getBlockCount,
  getRawTransaction,
  waitForZainoTip,
} from "./helpers";
import { startIndexer, stopIndexer } from "./indexer";
import { randomMainnetBurnAddress, randomRegtestBurnAddress } from "./regtestAddress";
import { killRegtestNode, spawnRegtestNode } from "./regtestNode";
import { getCapturedPcztHex, setRegtestActivationHeights } from "./zcashClientTestSeam";
import { findNewUtxo } from "./utils";

// What the network-upgrade activation suites (nu7Activation.test.ts,
// nu8Activation.test.ts) share: one regtest stack with a scheduled upgrade, and the
// transparent send flow driven through the account bridge. The `jest.mock` of the
// network module stays in each suite, since it must run before this file loads.

// Blocks of validity, counted from the target height, that @ledgerhq/zcash-utils
// requires a crafted transaction to keep (MIN_VALIDITY_BLOCKS: 3 for zcashd's
// expiring-soon rule + 5 of margin for the time spent signing).
export const MIN_VALIDITY_BLOCKS = 8;

export const ACCOUNT_INDEX = 0;
const COINBASE_MATURITY_BLOCKS = 100;
const SEND_AMOUNT = new BigNumber(50_000);

export type ZebraTransactionWithExpiry = Awaited<ReturnType<typeof getRawTransaction>> & {
  expiryheight?: number;
};

export type ActivationHeights = { nu7?: number; nu8?: number };

// The global section of the PCZT the signer last received.
export function capturedGlobal() {
  return parsePczt(getCapturedPcztHex(ACCOUNT_INDEX)).global;
}

async function stop(): Promise<void> {
  stopIndexer();
  setRegtestActivationHeights(undefined);
  await killRegtestNode();
}

export function createActivationHarness() {
  let setup: Awaited<ReturnType<typeof createBridgeSetup>>;
  let account: ZcashAccount;
  let burnAddress: string;
  let externalRecipient: string;

  async function mine(blocks: number): Promise<void> {
    await generateBlocksToAddress(blocks, burnAddress);
    await waitForZainoTip();
  }

  async function mineUntilTip(tip: number): Promise<void> {
    const current = await getBlockCount();
    expect(current).toBeLessThanOrEqual(tip);
    if (current < tip) await mine(tip - current);
  }

  async function syncAccount(): Promise<ZcashAccount> {
    const observable = setup.accountBridge.sync(account, { paginationConfig: {} });
    const previous = account;
    account = await new Promise<ZcashAccount>((resolve, reject) => {
      let current = previous;
      observable.subscribe({
        next: update => {
          current = update(current);
        },
        error: reject,
        complete: () => resolve(current),
      });
    });
    return account;
  }

  // The transparent send flow end to end, up to and including the signature.
  async function prepareAndSign(): Promise<SignedOperation> {
    const { accountBridge } = setup;
    const transaction: ZcashTransaction = {
      ...accountBridge.createTransaction(account),
      family: "zcash",
      transferType: "transparent",
      sender: "public",
      recipientType: "public",
      amount: SEND_AMOUNT,
      recipient: externalRecipient,
    };
    const prepared = await accountBridge.prepareTransaction(account, transaction);
    const status = await accountBridge.getTransactionStatus(account, prepared);
    expect(Object.keys(status.errors)).toEqual([]);

    const events = accountBridge.signOperation({ account, transaction: prepared, deviceId: "" });
    return new Promise<SignOperationEvent & { type: "signed" }>((resolve, reject) => {
      events.subscribe({
        next: event => {
          if (event.type === "signed") resolve(event);
        },
        error: reject,
        complete: () => reject(new Error("signOperation completed without a signature")),
      });
    }).then(event => event.signedOperation);
  }

  // Broadcasts, confirms the transaction in one block, and returns what zebra mined.
  async function broadcastAndMine(
    signedOperation: SignedOperation,
  ): Promise<ZebraTransactionWithExpiry> {
    const hash = await setup.accountBridge
      .broadcast({ signedOperation, account })
      .then(operation => operation.hash);
    await mine(1);
    return (await getRawTransaction(hash)) as ZebraTransactionWithExpiry;
  }

  // Syncs, then checks the account lost the amount and the ZIP 317 fee since `previous`.
  async function syncAndAssertSendDebit(previous: ZcashAccount): Promise<void> {
    await syncAccount();
    const fee = computeZip317Fee(
      0,
      0,
      previous.bitcoinResources.utxos.length,
      findNewUtxo(previous, account) !== undefined ? 2 : 1,
      LEGACY_MARGINAL_FEE,
    );
    assertTransparentBalanceDelta(previous, account, SEND_AMOUNT.plus(fee).negated());
  }

  // Starts the regtest stack with the given upgrades scheduled.
  async function start(heights: ActivationHeights): Promise<void> {
    setup = await createBridgeSetup();
    account = setup.account;
    burnAddress = randomRegtestBurnAddress();
    externalRecipient = randomMainnetBurnAddress();

    // The builder must see the schedule the node enforces, or it never caps.
    setRegtestActivationHeights(heights);
    await spawnRegtestNode(setup.address, {
      nu7ActivationHeight: heights.nu7,
      nu8ActivationHeight: heights.nu8,
    });

    // One coinbase to the account, confirmed past maturity by blocks mined to a
    // burn address, so the account only ever holds the one spendable UTXO (see
    // scenarii/zcash.ts).
    await generateBlocks(1);
    await generateBlocksToAddress(COINBASE_MATURITY_BLOCKS + 5, burnAddress);
    startIndexer();
    await waitForZainoTip();
    await syncAccount();
  }

  return {
    start,
    stop,
    mine,
    mineUntilTip,
    syncAccount,
    prepareAndSign,
    broadcastAndMine,
    syncAndAssertSendDebit,
    getAccount: () => account,
  };
}
