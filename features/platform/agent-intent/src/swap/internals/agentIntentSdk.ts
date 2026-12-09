// Copied from @ledgerhq/agent-intent-sdk 9f34135 (src/swapApproval.ts); replace with the SDK once the wallet depends on it.

const ERC20_APPROVE_CALLDATA = /^0x095ea7b30{24}([0-9a-f]{40})([0-9a-f]{64})$/;
const EVM_ADDRESS = /^0x[0-9a-f]{40}$/;
const ZERO_ADDRESS = `0x${"0".repeat(40)}`;
const TOKENS_THAT_REVERT_CHANGING_A_NONZERO_ALLOWANCE: ReadonlySet<string> = new Set([
  "0xdac17f958d2ee523a2206206994597c13d831ec7",
]);

type Erc20Approval = { spender: string; token?: string; amount: bigint };

export function parseErc20Approval(transaction: unknown): Erc20Approval | undefined {
  if (typeof transaction !== "object" || transaction === null) return undefined;
  const { to, calldata } = transaction as { to?: unknown; calldata?: unknown };
  if (typeof calldata !== "string") return undefined;
  const match = ERC20_APPROVE_CALLDATA.exec(calldata.toLowerCase());
  if (match === null) return undefined;
  const [, spender, amount] = match;

  const token = typeof to === "string" ? to.toLowerCase() : "";
  return {
    spender: `0x${spender}`,
    ...(EVM_ADDRESS.test(token) ? { token } : {}),
    amount: BigInt(`0x${amount}`),
  };
}

export function parseBaseUnits(amount: unknown): bigint | undefined {
  if (typeof amount === "string") return /^\d+$/.test(amount) ? BigInt(amount) : undefined;
  if (typeof amount === "number") {
    return Number.isSafeInteger(amount) && amount >= 0 ? BigInt(amount) : undefined;
  }
  return undefined;
}

export function isSwapApprovalRequired(flags: {
  isApproved?: unknown;
  isTokenApprovalRequired?: unknown;
}): boolean {
  return (
    flags.isApproved === false ||
    (flags.isTokenApprovalRequired === true && flags.isApproved !== true)
  );
}

type SwapApprovalQuote = {
  approvalRequired: boolean;
  permitRequired?: boolean | undefined;
  allowanceSpender?: string | undefined;
  allowanceToken?: string | undefined;
  allowanceAmount?: bigint | undefined;
  approvalAmount?: bigint | undefined;
};

type SwapApprovalContext = {
  network: string;
  swapsWithCalldata: boolean;
  soldTokenContract: string | undefined;
};

export type SwapApprovalRefusal =
  | "network_unsupported"
  | "approval_not_required"
  | "permit_required"
  | "provider_without_calldata"
  | "spender_invalid"
  | "spender_zero_address"
  | "token_invalid"
  | "sold_token_contract_unknown"
  | "approves_another_token"
  | "allowance_unknown"
  | "allowance_left";

export function swapApprovalRefusal(
  quote: SwapApprovalQuote,
  { network, swapsWithCalldata, soldTokenContract }: SwapApprovalContext,
): SwapApprovalRefusal | undefined {
  if (network !== "ethereum") return "network_unsupported";
  if (!quote.approvalRequired) return "approval_not_required";
  if (quote.permitRequired) return "permit_required";
  if (!swapsWithCalldata) return "provider_without_calldata";
  if (!isEvmAddress(quote.allowanceSpender)) return "spender_invalid";
  if (quote.allowanceSpender.toLowerCase() === ZERO_ADDRESS) return "spender_zero_address";
  if (!isEvmAddress(quote.allowanceToken)) return "token_invalid";
  if (soldTokenContract === undefined) return "sold_token_contract_unknown";
  if (quote.allowanceToken.toLowerCase() !== soldTokenContract.toLowerCase()) {
    return "approves_another_token";
  }
  if (!revertsUnlessAllowanceIsZero(quote)) return undefined;
  const { allowanceAmount } = quote;
  if (allowanceAmount === 0n) return undefined;
  return typeof allowanceAmount === "bigint" && allowanceAmount > 0n
    ? "allowance_left"
    : "allowance_unknown";
}

export function canResetSwapAllowance(
  quote: SwapApprovalQuote,
  context: SwapApprovalContext,
): boolean {
  return swapApprovalRefusal(quote, context) === "allowance_left" && quote.approvalAmount === 0n;
}

function isEvmAddress(value: string | undefined): value is string {
  return value !== undefined && EVM_ADDRESS.test(value.toLowerCase());
}

function revertsUnlessAllowanceIsZero(quote: Pick<SwapApprovalQuote, "allowanceToken">): boolean {
  const token = quote.allowanceToken?.toLowerCase();
  return token !== undefined && TOKENS_THAT_REVERT_CHANGING_A_NONZERO_ALLOWANCE.has(token);
}
