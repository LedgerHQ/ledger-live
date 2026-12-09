import { SwapBlockedError } from "../errors";
import type { AggregatorTransaction, DexTransaction } from "../prepareSwap";

const EVM_ADDRESS = /^0x[0-9a-fA-F]{40}$/;
const HEX_CALLDATA = /^0x(?:[0-9a-fA-F]{2})+$/;
const DECIMAL_DIGITS = /^\d+$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function weiOf(value: unknown): bigint {
  if (typeof value === "number" && Number.isSafeInteger(value) && value >= 0) return BigInt(value);
  if (typeof value === "string" && DECIMAL_DIGITS.test(value)) return BigInt(value);
  throw new SwapBlockedError("quote_unavailable", "The swap response has an invalid value.");
}

function gasEstimateOf(value: unknown): number | undefined {
  const gasLimit = typeof value === "string" ? Number(value) : value;
  return typeof gasLimit === "number" && Number.isSafeInteger(gasLimit) && gasLimit > 0
    ? gasLimit
    : undefined;
}

export function decodeDexTransaction(payload: unknown): DexTransaction {
  const swapResponse = isRecord(payload) ? payload.swapResponse : undefined;
  if (!isRecord(swapResponse)) {
    throw new SwapBlockedError("quote_unavailable", "The swap response is malformed.");
  }
  const { to, data } = swapResponse;
  if (typeof to !== "string" || !EVM_ADDRESS.test(to)) {
    throw new SwapBlockedError("quote_unavailable", "The swap response has no valid router.");
  }
  if (typeof data !== "string" || !HEX_CALLDATA.test(data)) {
    throw new SwapBlockedError("quote_unavailable", "The swap response has invalid calldata.");
  }
  return {
    recipient: to,
    data,
    value: weiOf(swapResponse.value),
    gasEstimate: gasEstimateOf(swapResponse.gasLimit),
  };
}

export function decodeAggregatorTransaction(payload: unknown): AggregatorTransaction {
  if (!isRecord(payload)) {
    throw new SwapBlockedError("quote_unavailable", "The swap response is malformed.");
  }
  const calldata = payload.extraTransactionParameters;
  if (payload.extraTransactionParametersType !== "EVM_CALLDATA" || typeof calldata !== "string") {
    throw new SwapBlockedError(
      "unsupported_provider",
      "The provider did not return EVM calldata for this swap.",
    );
  }
  const data = calldata.startsWith("0x") ? calldata : `0x${calldata}`;
  const recipient = payload.payinAddress;
  if (typeof recipient !== "string" || !EVM_ADDRESS.test(recipient)) {
    throw new SwapBlockedError("quote_unavailable", "The swap response has no valid router.");
  }
  if (!HEX_CALLDATA.test(data)) {
    throw new SwapBlockedError("quote_unavailable", "The swap response has invalid calldata.");
  }
  return { recipient, data };
}
