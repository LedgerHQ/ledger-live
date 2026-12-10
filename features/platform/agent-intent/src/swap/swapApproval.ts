import { erc20ApproveCalldata } from "./internals/erc20Approve";
import { toPrefixedEvmAddress } from "./internals/evmAddress";
import {
  canResetSwapAllowance,
  swapApprovalRefusal,
  type SwapApprovalRefusal,
} from "./internals/agentIntentSdk";
import { compareSwapAmounts } from "./swapReview";
import { SWAP_PROVIDERS, swapsWithCalldata, type SwapProviderRegistry } from "./swapProviders";
import type { SwapQuote } from "./swapQuote";

export const APPROVAL_CONFIRMATION_TIMEOUT_MS = 10 * 60_000;
export const APPROVAL_CONFIRMATION_REFRESH_MS = 5_000;

type ApprovalQuote = Pick<
  SwapQuote,
  | "provider"
  | "providerType"
  | "approvalRequired"
  | "permitRequired"
  | "allowanceSpender"
  | "allowanceToken"
  | "allowanceAmount"
  | "approvalAmount"
  | "approvalCalldata"
>;

export type ApprovableQuote = ApprovalQuote &
  Required<Pick<SwapQuote, "allowanceSpender" | "allowanceToken">>;

export type ResettableQuote = ApprovalQuote &
  Required<Pick<SwapQuote, "allowanceToken" | "approvalCalldata">>;

export type UnofferedApprovalReason =
  | "sold_token_unavailable"
  | "sold_token_contract_unknown"
  | "approves_another_token"
  | "allowance_unknown"
  | "allowance_left";

export type SoldTokenLookup =
  | Readonly<{ status: "pending" }>
  | Readonly<{ status: "failed" }>
  | Readonly<{ status: "resolved"; contract: string | undefined }>;

export type SwapApprovalKind = "approval" | "reset";

export type AllowanceResetStepState = "current" | "unconfirmed" | "done";

export type SwapApprovalCall = Readonly<{ to: string; data: string }>;

export type SentSwapApproval = Readonly<{
  intentId: string;
  hash?: string;
  sentAt: number;
  amount: string;
  units: bigint;
  confirmed?: boolean;
}>;

type AllowanceOf = Pick<SwapQuote, "allowanceToken" | "allowanceSpender">;

const UNSUPPORTED_ROUTE_REFUSALS: ReadonlySet<SwapApprovalRefusal> = new Set([
  "network_unsupported",
  "approval_not_required",
  "permit_required",
  "provider_without_calldata",
  "spender_invalid",
  "spender_zero_address",
  "token_invalid",
]);

function approvalContext(
  quote: ApprovalQuote,
  network: string,
  soldTokenContract: string | undefined,
  providers: SwapProviderRegistry,
) {
  return { network, swapsWithCalldata: swapsWithCalldata(quote, providers), soldTokenContract };
}

export function canApproveQuote(
  quote: ApprovalQuote,
  network: string,
  soldTokenContract: string | undefined,
  providers: SwapProviderRegistry = SWAP_PROVIDERS,
): quote is ApprovableQuote {
  const context = approvalContext(quote, network, soldTokenContract, providers);
  return swapApprovalRefusal(quote, context) === undefined;
}

export function canResetAllowance(
  quote: ApprovalQuote,
  network: string,
  soldTokenContract: string | undefined,
  providers: SwapProviderRegistry = SWAP_PROVIDERS,
): quote is ResettableQuote {
  const context = approvalContext(quote, network, soldTokenContract, providers);
  return quote.approvalCalldata !== undefined && canResetSwapAllowance(quote, context);
}

export function unofferedApprovalReason(
  quote: ApprovalQuote,
  network: string,
  soldToken: SoldTokenLookup,
  providers: SwapProviderRegistry = SWAP_PROVIDERS,
): UnofferedApprovalReason | undefined {
  if (soldToken.status === "pending") return undefined;
  const contract = soldToken.status === "resolved" ? soldToken.contract : undefined;
  const refusal = swapApprovalRefusal(quote, approvalContext(quote, network, contract, providers));
  if (refusal === undefined || UNSUPPORTED_ROUTE_REFUSALS.has(refusal)) return undefined;
  if (soldToken.status === "failed") return "sold_token_unavailable";
  if (canResetAllowance(quote, network, contract, providers)) return undefined;
  return refusal as UnofferedApprovalReason;
}

export function swapApprovalCall(
  quote: ApprovableQuote,
  amountFromUnits: bigint,
): SwapApprovalCall {
  return {
    to: quote.allowanceToken,
    data: erc20ApproveCalldata(quote.allowanceSpender, amountFromUnits),
  };
}

export function allowanceResetCall(quote: ResettableQuote): SwapApprovalCall {
  return { to: quote.allowanceToken, data: quote.approvalCalldata };
}

export function sentSwapApprovalKey(
  sender: string,
  { allowanceToken, allowanceSpender }: AllowanceOf,
  kind: SwapApprovalKind,
): string {
  return [toPrefixedEvmAddress(sender), allowanceToken, allowanceSpender, kind].join(":");
}

export function awaitsApprovalConfirmation(
  sent: SentSwapApproval | undefined,
  now: number,
): boolean {
  return (
    sent !== undefined && !sent.confirmed && now - sent.sentAt < APPROVAL_CONFIRMATION_TIMEOUT_MS
  );
}

export function allowanceResetStepState(
  sentReset: SentSwapApproval | undefined,
  { intentId, now, resettable }: Readonly<{ intentId: string; now: number; resettable: boolean }>,
): AllowanceResetStepState | undefined {
  if (awaitsApprovalConfirmation(sentReset, now)) return "unconfirmed";
  if (resettable) return "current";
  const isConfirmedForThisIntent = sentReset?.confirmed === true && sentReset.intentId === intentId;
  return isConfirmedForThisIntent ? "done" : undefined;
}

export function unconfirmedApprovalHash(sent: SentSwapApproval | undefined): string | undefined {
  return sent?.confirmed ? undefined : sent?.hash;
}

export function confirmsSentApproval(
  sent: SentSwapApproval | undefined,
  quote: Pick<SwapQuote, "approvalRequired" | "allowanceAmount"> | undefined,
  quotedAt: number,
  fromAmount: string,
  kind: SwapApprovalKind,
): boolean {
  if (!sent || sent.confirmed || !quote || quotedAt <= sent.sentAt) return false;
  if (kind === "reset") return quote.allowanceAmount === 0n;
  const allowanceCoversApproval =
    quote.allowanceAmount !== undefined && quote.allowanceAmount >= sent.units;
  const swapLargerThanApproved = (compareSwapAmounts(fromAmount, sent.amount) ?? 1) > 0;
  const allowanceConfirmsApproval =
    allowanceCoversApproval && (!quote.approvalRequired || swapLargerThanApproved);
  const swapAtLeastAsLargeNeedsNoApproval =
    !quote.approvalRequired && (compareSwapAmounts(fromAmount, sent.amount) ?? -1) >= 0;
  return allowanceConfirmsApproval || swapAtLeastAsLargeNeedsNoApproval;
}
