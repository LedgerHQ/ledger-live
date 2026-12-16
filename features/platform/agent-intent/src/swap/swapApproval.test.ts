import {
  allowanceResetCall,
  allowanceResetStepState,
  APPROVAL_CONFIRMATION_TIMEOUT_MS,
  awaitsApprovalConfirmation,
  canApproveQuote,
  canResetAllowance,
  confirmsSentApproval,
  sentSwapApprovalKey,
  swapApprovalCall,
  unofferedApprovalReason,
  type SentSwapApproval,
} from "./swapApproval";
import type { SwapQuote } from "./swapQuote";

const ONEINCH_ROUTER = "0x111111125421ca6dc452d289314280a0f8842a65";
const USDC_CONTRACT = "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48";
const USDT_CONTRACT = "0xdac17f958d2ee523a2206206994597c13d831ec7";
const USDT_RESET = `0x095ea7b3${ONEINCH_ROUTER.slice(2).padStart(64, "0")}${"0".repeat(64)}`;

const quote = (overrides: Partial<SwapQuote> = {}): SwapQuote => ({
  provider: "oneinch",
  providerType: "DEX",
  type: "float",
  fromAmount: "10",
  toAmount: "0.003",
  approvalRequired: true,
  allowanceSpender: ONEINCH_ROUTER,
  allowanceToken: USDC_CONTRACT,
  ...overrides,
});

const usdtQuote = (overrides: Partial<SwapQuote> = {}) =>
  quote({ allowanceToken: USDT_CONTRACT, ...overrides });

const sent = (overrides: Partial<SentSwapApproval> = {}): SentSwapApproval => ({
  intentId: "intent-1",
  sentAt: 1_000,
  amount: "10",
  units: 10_000_000n,
  ...overrides,
});

describe("canApproveQuote", () => {
  it("should approve the sold token for the quote's spender on Ethereum", () => {
    expect(canApproveQuote(quote(), "ethereum", USDC_CONTRACT)).toBe(true);
  });

  it.each([
    ["on another network", quote(), "polygon", USDC_CONTRACT],
    [
      "for a quote that needs no approval",
      quote({ approvalRequired: false }),
      "ethereum",
      USDC_CONTRACT,
    ],
    ["for a quote that needs a permit", quote({ permitRequired: true }), "ethereum", USDC_CONTRACT],
    ["for a token other than the one sold", quote(), "ethereum", USDT_CONTRACT],
    ["while the sold token's contract is unknown", quote(), "ethereum", undefined],
    [
      "for a provider that answers without calldata",
      quote({ provider: "changelly", providerType: "CEX" }),
      "ethereum",
      USDC_CONTRACT,
    ],
  ])("should not approve %s", (_, swapQuote, network, soldTokenContract) => {
    expect(canApproveQuote(swapQuote, network, soldTokenContract)).toBe(false);
  });

  it("should approve USDT once its allowance is back to 0", () => {
    expect(canApproveQuote(usdtQuote({ allowanceAmount: 0n }), "ethereum", USDT_CONTRACT)).toBe(
      true,
    );
  });
});

describe("canResetAllowance", () => {
  it("should reset a USDT allowance the quote's approval sets back to 0", () => {
    const resettable = usdtQuote({
      allowanceAmount: 5n,
      approvalAmount: 0n,
      approvalCalldata: USDT_RESET,
    });

    expect(canResetAllowance(resettable, "ethereum", USDT_CONTRACT)).toBe(true);
    expect(canApproveQuote(resettable, "ethereum", USDT_CONTRACT)).toBe(false);
  });

  it("should not reset a USDT allowance that is already 0", () => {
    const zero = usdtQuote({
      allowanceAmount: 0n,
      approvalAmount: 0n,
      approvalCalldata: USDT_RESET,
    });

    expect(canResetAllowance(zero, "ethereum", USDT_CONTRACT)).toBe(false);
  });

  it("should not reset with an approval that sets a new amount", () => {
    const approval = usdtQuote({ allowanceAmount: 5n, approvalAmount: 7n, approvalCalldata: "0x" });

    expect(canResetAllowance(approval, "ethereum", USDT_CONTRACT)).toBe(false);
  });
});

describe("unofferedApprovalReason", () => {
  it.each([
    ["the sold token is still loading", quote(), { status: "pending" } as const, undefined],
    [
      "an approval is offered",
      quote(),
      { status: "resolved", contract: USDC_CONTRACT } as const,
      undefined,
    ],
    [
      "no approval is needed",
      quote({ approvalRequired: false }),
      { status: "failed" } as const,
      undefined,
    ],
    [
      "the sold token could not be loaded",
      quote(),
      { status: "failed" } as const,
      "sold_token_unavailable",
    ],
    [
      "the sold token has no contract",
      quote(),
      { status: "resolved", contract: undefined } as const,
      "sold_token_contract_unknown",
    ],
    [
      "the quote approves another token",
      quote(),
      { status: "resolved", contract: USDT_CONTRACT } as const,
      "approves_another_token",
    ],
    [
      "a USDT allowance is unknown",
      usdtQuote(),
      { status: "resolved", contract: USDT_CONTRACT } as const,
      "allowance_unknown",
    ],
    [
      "a USDT allowance is left and cannot be reset here",
      usdtQuote({ allowanceAmount: 5n }),
      { status: "resolved", contract: USDT_CONTRACT } as const,
      "allowance_left",
    ],
    [
      "a USDT allowance is left and can be reset here",
      usdtQuote({ allowanceAmount: 5n, approvalAmount: 0n, approvalCalldata: USDT_RESET }),
      { status: "resolved", contract: USDT_CONTRACT } as const,
      undefined,
    ],
  ])("should say why no approval is offered when %s", (_, swapQuote, soldToken, expected) => {
    expect(unofferedApprovalReason(swapQuote, "ethereum", soldToken)).toBe(expected);
  });
});

describe("swapApprovalCall", () => {
  it("should approve the swapped amount for the spender on the token contract", () => {
    expect(swapApprovalCall(quote() as never, 10_000_000n)).toEqual({
      to: USDC_CONTRACT,
      data: `0x095ea7b3${ONEINCH_ROUTER.slice(2).padStart(64, "0")}${"989680".padStart(64, "0")}`,
    });
  });
});

describe("allowanceResetCall", () => {
  it("should send the quote's reset unchanged", () => {
    expect(allowanceResetCall(usdtQuote({ approvalCalldata: USDT_RESET }) as never)).toEqual({
      to: USDT_CONTRACT,
      data: USDT_RESET,
    });
  });
});

describe("sentSwapApprovalKey", () => {
  it("should name an approval by its owner, token, spender and kind, whatever the owner's spelling", () => {
    expect(sentSwapApprovalKey("0xABC", quote(), "approval")).toBe(
      sentSwapApprovalKey("0xabc", quote(), "approval"),
    );
    expect(sentSwapApprovalKey("abc", quote(), "approval")).toBe(
      sentSwapApprovalKey("0xABC", quote(), "approval"),
    );
    expect(sentSwapApprovalKey("0xabc", quote(), "reset")).not.toBe(
      sentSwapApprovalKey("0xabc", quote(), "approval"),
    );
  });
});

describe("awaitsApprovalConfirmation", () => {
  it("should wait for an approval sent less than ten minutes ago", () => {
    expect(awaitsApprovalConfirmation(sent(), 1_000 + APPROVAL_CONFIRMATION_TIMEOUT_MS - 1)).toBe(
      true,
    );
  });

  it("should stop waiting after ten minutes, or once it is confirmed", () => {
    expect(awaitsApprovalConfirmation(sent(), 1_000 + APPROVAL_CONFIRMATION_TIMEOUT_MS)).toBe(
      false,
    );
    expect(awaitsApprovalConfirmation(sent({ confirmed: true }), 1_001)).toBe(false);
    expect(awaitsApprovalConfirmation(undefined, 1_001)).toBe(false);
  });
});

describe("allowanceResetStepState", () => {
  const step = { intentId: "intent-1", now: 2_000, resettable: false };

  it("should make the reset the current step while the quote offers it", () => {
    expect(allowanceResetStepState(undefined, { ...step, resettable: true })).toBe("current");
  });

  it("should leave a sent reset unconfirmed until a quote confirms it, even if still offered", () => {
    expect(allowanceResetStepState(sent(), { ...step, resettable: true })).toBe("unconfirmed");
  });

  it("should offer the reset again once the sent one stops waiting unconfirmed", () => {
    const later = { ...step, now: 1_000 + APPROVAL_CONFIRMATION_TIMEOUT_MS, resettable: true };
    expect(allowanceResetStepState(sent(), later)).toBe("current");
  });

  it("should mark the reset done once confirmed for this intent only", () => {
    expect(allowanceResetStepState(sent({ confirmed: true }), step)).toBe("done");
    expect(
      allowanceResetStepState(sent({ confirmed: true, intentId: "intent-2" }), step),
    ).toBeUndefined();
  });

  it("should not show the step when no reset is offered or sent", () => {
    expect(allowanceResetStepState(undefined, step)).toBeUndefined();
  });
});

describe("confirmsSentApproval", () => {
  const allowance = (allowanceAmount: bigint | undefined, approvalRequired = true) => ({
    allowanceAmount,
    approvalRequired,
  });

  it("should confirm an approval once a later quote's allowance covers it and needs no approval", () => {
    expect(
      confirmsSentApproval(sent(), allowance(10_000_000n, false), 2_000, "9", "approval"),
    ).toBe(true);
    expect(confirmsSentApproval(sent(), allowance(9_999_999n, false), 2_000, "9", "approval")).toBe(
      false,
    );
  });

  it("should keep waiting while a later quote still asks to approve the amount just approved", () => {
    expect(confirmsSentApproval(sent(), allowance(10_000_000n), 2_000, "10", "approval")).toBe(
      false,
    );
  });

  it("should confirm an approval covered by the allowance when a larger swap needs a new one", () => {
    expect(confirmsSentApproval(sent(), allowance(10_000_000n), 2_000, "11", "approval")).toBe(
      true,
    );
  });

  it("should not confirm with a quote fetched before the approval was sent", () => {
    expect(
      confirmsSentApproval(sent(), allowance(10_000_000n, false), 1_000, "10", "approval"),
    ).toBe(false);
  });

  it("should confirm an approval once a later quote needs none for a swap at least as large", () => {
    expect(confirmsSentApproval(sent(), allowance(undefined, false), 2_000, "10", "approval")).toBe(
      true,
    );
    expect(confirmsSentApproval(sent(), allowance(undefined, false), 2_000, "9", "approval")).toBe(
      false,
    );
  });

  it("should confirm a reset only once the allowance is exactly 0", () => {
    expect(confirmsSentApproval(sent(), allowance(0n), 2_000, "10", "reset")).toBe(true);
    expect(confirmsSentApproval(sent(), allowance(5n), 2_000, "10", "reset")).toBe(false);
  });
});
