export type SwapBlockReason =
  | "no_route"
  | "quote_unavailable"
  | "insufficient_balance"
  | "amount_out_of_range"
  | "approval_required"
  | "permit_required"
  | "value_mismatch"
  | "unsupported_provider";

export class SwapBlockedError extends Error {
  readonly reason: SwapBlockReason;
  readonly fromQuoteRequest: boolean;

  constructor(
    reason: SwapBlockReason,
    message?: string,
    options?: { cause?: unknown; fromQuoteRequest?: boolean },
  ) {
    super(message ?? reason, { cause: options?.cause });
    this.name = "SwapBlockedError";
    this.reason = reason;
    this.fromQuoteRequest = options?.fromQuoteRequest ?? false;
  }
}

export function swapBlockReasonOf(error: unknown): SwapBlockReason | undefined {
  return error instanceof SwapBlockedError ? error.reason : undefined;
}
