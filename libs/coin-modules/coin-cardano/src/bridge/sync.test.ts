import { encodeAccountId } from "@ledgerhq/ledger-wallet-framework/account";
import { encodeOperationId } from "@ledgerhq/ledger-wallet-framework/operation";
import type { Operation, OperationType } from "@ledgerhq/types-live";
import BigNumber from "bignumber.js";
import { lastValueFrom } from "rxjs";
import { getCardanoAccountFixture } from "../fixtures/accounts";
import { createMockContext } from "../fixtures/config";
import { makeGetAccountShape } from "../synchronisation";
import { CARDANO_UTXO_MODEL_VERSION, CardanoAccount } from "../types";
import { buildAccountBridge } from "./index";

jest.mock("../synchronisation");

const makeOperation = (accountId: string, hash: string, type: OperationType, date: Date) =>
  ({
    id: encodeOperationId(accountId, hash, type),
    accountId,
    hash,
    type,
    date,
    blockHeight: 1,
    value: new BigNumber(0),
    fee: new BigNumber(0),
    senders: [],
    recipients: [],
    extra: {},
  }) as unknown as Operation;

async function syncWith(
  initial: CardanoAccount,
  fetched: Operation[],
): Promise<CardanoAccount["operations"]> {
  jest.mocked(makeGetAccountShape).mockReturnValue(async () => ({ operations: fetched }));
  const bridge = buildAccountBridge(jest.fn(), createMockContext());
  const updater = await lastValueFrom(bridge.sync(initial, { paginationConfig: {} }));
  return updater(initial).operations;
}

describe("account sync", () => {
  const baseFixture = getCardanoAccountFixture({});
  const accountFixture: CardanoAccount = {
    ...baseFixture,
    id: encodeAccountId({
      type: "js",
      version: "2",
      currencyId: baseFixture.currency.id,
      xpubOrAddress: baseFixture.xpub ?? "",
      derivationMode: baseFixture.derivationMode,
    }),
  };
  const oldDate = new Date(2026, 0, 1);
  const newDate = new Date(2026, 0, 2);
  const withStoredModel = (utxoModelVersion: number, operations: Operation[]): CardanoAccount => ({
    ...accountFixture,
    operations,
    cardanoResources: { ...accountFixture.cardanoResources, utxoModelVersion },
  });

  it("replaces an operation stored under another type when the stored model is stale", async () => {
    const stored = makeOperation(accountFixture.id, "vote", "FEES", oldDate);
    const replayed = makeOperation(accountFixture.id, "vote", "DELEGATE_VOTE", oldDate);

    const operations = await syncWith(withStoredModel(1, [stored]), [replayed]);

    expect(operations.map(({ id }) => id)).toEqual([replayed.id]);
  });

  it("keeps the stored operations next to the fetched ones when the stored model is current", async () => {
    const stored = makeOperation(accountFixture.id, "older", "OUT", oldDate);
    const fetched = makeOperation(accountFixture.id, "newer", "IN", newDate);

    const operations = await syncWith(withStoredModel(CARDANO_UTXO_MODEL_VERSION, [stored]), [
      fetched,
    ]);

    expect(operations.map(({ id }) => id)).toEqual([fetched.id, stored.id]);
  });
});
