import type { Logger } from "@ledgerhq/coin-module-framework/config";
import { Operation } from "@ledgerhq/coin-module-framework/api/types";
import { CryptoCurrency } from "@ledgerhq/ledger-wallet-framework/types";
import { encodeAddress } from "@polkadot/util-crypto";
import { type PolkadotCoinConfig } from "../config";
import network from "../network";
import { PolkadotOperation } from "../types";

// Rewards and slashes come from staking events, not from an extrinsic the account signed
const EVENT_OPERATION_TYPES = new Set(["REWARD_PAYOUT", "SLASH"]);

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
    config.ss58Prefix === undefined ? addr : encodeAddress(addr, config.ss58Prefix),
    currency,
    startAt,
    limit,
  );
  const blockHeight = operations.length > 0 ? (operations.slice(-1)[0].blockHeight ?? 0) : 0;
  return [operations.map(convertToCoreOperation), blockHeight];
}

function buildFamilyExtra(extra: PolkadotOperation["extra"]): Record<string, unknown> | undefined {
  if (!extra?.palletMethod) return undefined;

  return {
    palletMethod: extra.palletMethod,
    ...(extra.transferAmount !== undefined
      ? { transferAmount: extra.transferAmount.toFixed() }
      : {}),
    ...(extra.bondedAmount !== undefined ? { bondedAmount: extra.bondedAmount.toFixed() } : {}),
    ...(extra.unbondedAmount !== undefined
      ? { unbondedAmount: extra.unbondedAmount.toFixed() }
      : {}),
    ...(extra.withdrawUnbondedAmount !== undefined
      ? { withdrawUnbondedAmount: extra.withdrawUnbondedAmount.toFixed() }
      : {}),
    ...(extra.validatorStash !== undefined ? { validatorStash: extra.validatorStash } : {}),
    ...(extra.validators !== undefined ? { validators: extra.validators } : {}),
  };
}

const convertToCoreOperation = (operation: PolkadotOperation): Operation => {
  const { hash, type, value, fee, blockHeight, senders, recipients, date, extra } = operation;
  const signedExtrinsic = !EVENT_OPERATION_TYPES.has(type);
  const eventIdSuffix = signedExtrinsic ? "" : `-${type}-${hash}`;
  const valueWithoutFee = type === "IN" ? value : value.minus(fee);
  const familyExtra = buildFamilyExtra(extra);
  return {
    id: `${blockHeight ?? 0}-${extra.index}${eventIdSuffix}`,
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
    ...(familyExtra ? { details: { familyExtra } } : {}),
  };
};
