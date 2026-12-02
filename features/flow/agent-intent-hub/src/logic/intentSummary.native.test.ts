import {
  mockAgentIntentRecord,
  mockEvmSendOperation,
  mockSolanaSendOperation,
  mockSwapOperation,
} from "@domain/entity-agent-intent/schema.mock";
import { displayAmount, summarizeIntent } from "./intentSummary";

describe("summarizeIntent", () => {
  it("should summarize a native EVM send", () => {
    const summary = summarizeIntent(
      mockAgentIntentRecord({ intent: mockEvmSendOperation({ amount: "250000000000000000" }) }),
    );

    expect(summary).toMatchObject({ kind: "send" });
    expect(summary.kind === "send" && displayAmount(summary.asset)).toBe("0.25 ETH");
  });

  it("should summarize a native Solana send", () => {
    const summary = summarizeIntent(
      mockAgentIntentRecord({ intent: mockSolanaSendOperation({ amount: "30000000000" }) }),
    );

    expect(summary.kind === "send" && displayAmount(summary.asset)).toBe("30 SOL");
  });

  it("should show a token send in raw units", () => {
    const summary = summarizeIntent(
      mockAgentIntentRecord({
        intent: mockEvmSendOperation({
          amount: "2500000",
          asset: { type: "erc20", assetReference: "0xa0b8" },
        }),
      }),
    );

    expect(summary.kind === "send" && displayAmount(summary.asset)).toBe("2,500,000 token");
  });

  it("should summarize a swap by its signed assets", () => {
    const summary = summarizeIntent(
      mockAgentIntentRecord({
        intent: mockSwapOperation({ fromAmount: "1", toAmount: "1643.31" }),
      }),
    );

    expect(
      summary.kind === "swap" && [displayAmount(summary.from), displayAmount(summary.to)],
    ).toEqual(["1 ETH", "1,643.31 USDC"]);
  });

  it("should report an operation it does not know as unknown", () => {
    const record = mockAgentIntentRecord();
    const summary = summarizeIntent({ ...record, intent: { type: "mint" } } as never);

    expect(summary.kind).toBe("unknown");
  });
});
