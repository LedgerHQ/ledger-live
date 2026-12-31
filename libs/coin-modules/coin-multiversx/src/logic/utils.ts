import type {
  StakingTransactionIntent,
  TransactionIntent,
} from "@ledgerhq/coin-module-framework/api/index";
import { GAS, GAS_PER_DATA_BYTE, MIN_GAS_LIMIT, PROTOCOL_REWARD_SENDER } from "../constants";
import { GasLessThanEstimate } from "../errors";
import type { MultiversXApiTransaction } from "../types";

type GasAndData = {
  gasLimit: number;
  data?: string;
};

// MultiversX transaction `data` must be base64-encoded, and hex amounts must be
// even-length so the protocol parses them correctly (see src/encode.ts).
function toEvenHex(amount: bigint): string {
  const hex = amount.toString(16);
  return hex.length % 2 === 0 ? hex : `0${hex}`;
}

function encodeData(payload: string): string {
  return Buffer.from(payload).toString("base64");
}

export function buildESDTTransferData(tokenIdentifier: string, amount: bigint): string {
  const hexId = Buffer.from(tokenIdentifier).toString("hex");
  return encodeData(`ESDTTransfer@${hexId}@${toEvenHex(amount)}`);
}

export function buildDelegateData(): string {
  return encodeData("delegate");
}

export function buildReDelegateData(): string {
  return encodeData("reDelegateRewards");
}

export function buildUnDelegateData(amount: bigint): string {
  return encodeData(`unDelegate@${toEvenHex(amount)}`);
}

export function buildClaimRewardsData(): string {
  return encodeData("claimRewards");
}

export function buildWithdrawData(): string {
  return encodeData("withdraw");
}

export function getGasAndData(intent: TransactionIntent | StakingTransactionIntent): GasAndData {
  const txType = intent.type;

  if (txType === "delegate" || txType === "stake.createAccount") {
    return { gasLimit: GAS.DELEGATE, data: buildDelegateData() };
  }

  if (txType === "reDelegateRewards") {
    return { gasLimit: GAS.DELEGATE, data: buildReDelegateData() };
  }

  if (txType === "unDelegate" || txType === "stake.undelegate") {
    return { gasLimit: GAS.DELEGATE, data: buildUnDelegateData(intent.amount) };
  }

  if (txType === "withdraw" || txType === "stake.withdraw") {
    return { gasLimit: GAS.DELEGATE, data: buildWithdrawData() };
  }

  if (txType === "claimRewards") {
    return { gasLimit: GAS.CLAIM, data: buildClaimRewardsData() };
  }

  if (intent.asset.type === "esdt") {
    const reference = "assetReference" in intent.asset ? intent.asset.assetReference : undefined;

    if (!reference) return { gasLimit: GAS.ESDT_TRANSFER };

    return {
      gasLimit: GAS.ESDT_TRANSFER,
      data: buildESDTTransferData(reference, intent.amount),
    };
  }

  return { gasLimit: MIN_GAS_LIMIT };
}

export function getMinGasLimitForData(data: string | undefined): bigint {
  const dataBytes = data ? Buffer.from(data, "base64").length : 0;

  return BigInt(MIN_GAS_LIMIT + dataBytes * GAS_PER_DATA_BYTE);
}

export function getCustomGasLimit(
  parameters: Record<string, unknown> | undefined,
): bigint | undefined {
  const gasLimit = parameters?.gasLimit;
  if (typeof gasLimit === "bigint") return gasLimit;
  if (typeof gasLimit === "number" || typeof gasLimit === "string") return BigInt(gasLimit);
  return undefined;
}

export function assertGasLimitCoversData(gasLimit: bigint, data: string | undefined): void {
  const minGasLimit = getMinGasLimitForData(data);

  if (gasLimit < minGasLimit) {
    throw new GasLessThanEstimate(
      `Gas limit ${gasLimit} is below the ${minGasLimit} needed for the data`,
    );
  }
}

export function getFeesPayer(tx: MultiversXApiTransaction): string | undefined {
  if (tx.sender === PROTOCOL_REWARD_SENDER) return undefined;
  return tx.relayer ?? tx.sender;
}
