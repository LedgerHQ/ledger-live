// Copied from @ledgerhq/agent-intent-sdk 9f34135 (src/swapApproval.ts); replace with the SDK once the wallet depends on it.

const ERC20_APPROVE_CALLDATA = /^0x095ea7b30{24}([0-9a-f]{40})([0-9a-f]{64})$/;
const EVM_ADDRESS = /^0x[0-9a-f]{40}$/;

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
