import { SwapBlockedError } from "../errors";
import type { SwapQuote, SwapQuoteRequest } from "../swapQuote";
import { isSwapApprovalRequired, parseBaseUnits, parseErc20Approval } from "./agentIntentSdk";
import { numberToDecimal } from "./swapAmounts";
import { ABI_WORD_HEX_LENGTH, ERC20_APPROVE_SELECTOR } from "./erc20Approve";

const AMOUNT_LIMIT_ERROR_CODES: ReadonlySet<string> = new Set([
  "amount_off_limits",
  "amount_too_low",
  "amount_too_high",
]);

const EVM_ADDRESS_PATTERN = /^0x[0-9a-f]{40}$/;

export function selectSwapQuote(
  rows: unknown,
  { provider, amountFrom }: Pick<SwapQuoteRequest, "provider" | "amountFrom">,
): SwapQuote {
  if (!Array.isArray(rows)) {
    throw new SwapBlockedError("quote_unavailable", "The Swap quote response is malformed.");
  }

  const wantedProvider = provider.toLowerCase();
  const candidates = rows.filter(
    (entry): entry is Record<string, unknown> =>
      isRecord(entry) && String(entry.provider).toLowerCase() === wantedProvider,
  );
  const floatRateIsTheOneSwapPrices = candidates.find(entry => entry.type === "float");
  const chosen = floatRateIsTheOneSwapPrices ?? candidates[0];
  if (!chosen) {
    throw new SwapBlockedError("no_route", `${provider} returned no quote for this pair.`);
  }

  if (typeof chosen.code === "string") {
    throw new SwapBlockedError(
      AMOUNT_LIMIT_ERROR_CODES.has(chosen.code) ? "amount_out_of_range" : "no_route",
      typeof chosen.message === "string" ? chosen.message : undefined,
    );
  }
  return decodeSwapQuote(chosen, amountFrom);
}

function decodeSwapQuote(entry: Record<string, unknown>, requestedAmountFrom: string): SwapQuote {
  if (
    typeof entry.provider !== "string" ||
    typeof entry.providerType !== "string" ||
    typeof entry.amountTo !== "number"
  ) {
    throw new SwapBlockedError("quote_unavailable", "The Swap quote response is malformed.");
  }

  const customFields = isRecord(entry.customFields) ? entry.customFields : undefined;
  return {
    provider: entry.provider,
    providerType: entry.providerType,
    type: typeof entry.type === "string" ? entry.type : "float",
    fromAmount:
      typeof entry.amountFrom === "number"
        ? numberToDecimal(entry.amountFrom)
        : requestedAmountFrom,
    toAmount: numberToDecimal(entry.amountTo),
    ...pricingOf(entry),
    ...(customFields?.permitData ? { permitRequired: true } : {}),
    ...(customFields ? { customFields } : {}),
    ...allowanceOf(entry),
  };
}

function pricingOf(
  entry: Record<string, unknown>,
): Pick<SwapQuote, "exchangeRate" | "slippage" | "gasLimit"> {
  const networkFees = isRecord(entry.networkFees) ? entry.networkFees : undefined;
  return {
    ...(typeof entry.exchangeRate === "number"
      ? { exchangeRate: numberToDecimal(entry.exchangeRate) }
      : {}),
    ...(typeof entry.slippage === "number" ? { slippage: entry.slippage } : {}),
    ...(typeof networkFees?.gasLimit === "string" ? { gasLimit: networkFees.gasLimit } : {}),
  };
}

function allowanceOf(
  entry: Record<string, unknown>,
): Pick<
  SwapQuote,
  | "approvalRequired"
  | "allowanceSpender"
  | "allowanceToken"
  | "allowanceAmount"
  | "approvalAmount"
  | "approvalCalldata"
  | "pullsThroughAllowance"
> {
  const allowance = isRecord(entry.tokenAllowanceData) ? entry.tokenAllowanceData : undefined;
  const tags = isRecord(entry.tags) ? entry.tags : undefined;
  const approvalTransaction = isRecord(allowance?.approvalTransaction)
    ? allowance.approvalTransaction
    : undefined;
  const approval = approvalOf(approvalTransaction);
  const approvalAmount = parseErc20Approval(approvalTransaction)?.amount;
  const allowanceAmount = parseBaseUnits(allowance?.approvedAmount);

  return {
    approvalRequired: isSwapApprovalRequired({
      isApproved: allowance?.isApproved,
      isTokenApprovalRequired: tags?.isTokenApprovalRequired,
    }),
    ...(approval?.spender ? { allowanceSpender: approval.spender } : {}),
    ...(approval?.token ? { allowanceToken: approval.token } : {}),
    ...(approvalAmount !== undefined && typeof approvalTransaction?.calldata === "string"
      ? { approvalAmount, approvalCalldata: approvalTransaction.calldata }
      : {}),
    ...(allowanceAmount === undefined ? {} : { allowanceAmount }),
    ...(allowance ? { pullsThroughAllowance: true } : {}),
  };
}

function approvalOf(approvalTransaction: unknown): { spender: string; token?: string } | undefined {
  if (!isRecord(approvalTransaction) || typeof approvalTransaction.calldata !== "string") {
    return undefined;
  }
  const calldata = approvalTransaction.calldata.toLowerCase();
  if (!calldata.startsWith(ERC20_APPROVE_SELECTOR)) return undefined;

  const spenderWord = calldata.slice(
    ERC20_APPROVE_SELECTOR.length,
    ERC20_APPROVE_SELECTOR.length + ABI_WORD_HEX_LENGTH,
  );
  if (!/^[0-9a-f]{64}$/.test(spenderWord)) return undefined;
  const token =
    typeof approvalTransaction.to === "string" ? approvalTransaction.to.toLowerCase() : "";
  return {
    spender: `0x${spenderWord.slice(-40)}`,
    ...(EVM_ADDRESS_PATTERN.test(token) ? { token } : {}),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
