import type { Logger } from "@ledgerhq/coin-module-framework/config";
import { Operation } from "@ledgerhq/coin-module-framework/api/types";
import { CryptoCurrency } from "@ledgerhq/ledger-wallet-framework/types";
import { type PolkadotCoinConfig } from "../config";
import network from "../network";
import { PolkadotOperation } from "../types";
import { toAssetFees } from "./getBlock";

// Rewards and slashes come from staking events, not from an extrinsic the account signed
const EVENT_OPERATION_TYPES = new Set(["REWARD_PAYOUT", "SLASH"]);

const EXTRINSIC_LOOKUP_CONCURRENCY = 10;

export async function listOperations(
  logger: Logger,
  config: PolkadotCoinConfig,
  addr: string,
  { limit, startAt }: { limit?: number | undefined; startAt?: number | undefined },
  currency?: CryptoCurrency,
): Promise<[Operation[], number]> {
  //The accountId is used to map Operations to Live types.
  const fakeAccountId = "";
  const operations = await network.getOperations(
    logger,
    config,
    fakeAccountId,
    addr,
    currency,
    startAt,
    limit,
  );
  const blockHeight = operations.length > 0 ? (operations.slice(-1)[0].blockHeight ?? 0) : 0;
  const lookUpAssetFees = config.feesPayableInOtherAssets === true;
  const coreOperations = await mapInBatches(operations, EXTRINSIC_LOOKUP_CONCURRENCY, operation => {
    const coreOperation = convertToCoreOperation(operation);
    return lookUpAssetFees ? withActualFees(config, operation, coreOperation) : coreOperation;
  });
  return [coreOperations, blockHeight];
}

// The indexer reports the fee in the native asset even when Asset Hub charged it in another asset
async function withActualFees(
  config: PolkadotCoinConfig,
  operation: PolkadotOperation,
  coreOperation: Operation,
): Promise<Operation> {
  const {
    blockHeight,
    type,
    extra: { index },
  } = operation;
  const accountPaidFees =
    coreOperation.tx.feesPayer !== undefined && type !== "IN" && coreOperation.tx.fees > 0n;
  if (!accountPaidFees || typeof blockHeight !== "number" || typeof index !== "number") {
    return coreOperation;
  }

  const assetFees = toAssetFees(await network.getExtrinsic(config, blockHeight, index));
  if (!assetFees) {
    return coreOperation;
  }
  return {
    ...coreOperation,
    tx: { ...coreOperation.tx, fees: 0n },
    details: { assetFees },
  };
}

async function mapInBatches<T, R>(
  items: T[],
  batchSize: number,
  mapper: (item: T) => R | Promise<R>,
): Promise<R[]> {
  const batchStarts = Array.from(
    { length: Math.ceil(items.length / batchSize) },
    (_, i) => i * batchSize,
  );
  return batchStarts.reduce<Promise<R[]>>(async (previous, start) => {
    const results = await previous;
    results.push(...(await Promise.all(items.slice(start, start + batchSize).map(mapper))));
    return results;
  }, Promise.resolve([]));
}

const convertToCoreOperation = (operation: PolkadotOperation): Operation => {
  const { hash, type, value, fee, blockHeight, senders, recipients, date, extra } = operation;
  const signedExtrinsic = !EVENT_OPERATION_TYPES.has(type);
  // The legacy value holds the fee the signer paid, which the framework adds back itself
  const valueWithoutFee = type === "IN" ? value : value.minus(fee);
  return {
    // The recommended identifier is to use the block ID (height or hash) and operation index.
    // However, `blockHash` is always set to `null` in our codebase.
    // https://wiki.polkadot.network/build/build-protocol-info/#unique-identifiers-for-extrinsics
    id: `${blockHeight ?? 0}-${extra.index}`,
    asset: { type: "native" },
    tx: {
      hash,
      fees: BigInt(fee.toFixed()),
      feesAsset: { type: "native" },
      ...(signedExtrinsic && senders[0] ? { feesPayer: senders[0] } : {}),
      block: {
        height: blockHeight ?? 0,
        hash: operation.blockHash ?? "",
        time: date,
      },
      date: date,
      failed: operation.hasFailed ?? false,
    },
    type,
    value: BigInt(valueWithoutFee.toFixed()),
    senders,
    recipients,
  };
};
