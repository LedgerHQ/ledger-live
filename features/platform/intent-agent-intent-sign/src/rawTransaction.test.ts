import {
  mockEvmAgentIntentCraft,
  mockSolanaAgentIntentCraft,
} from "@domain/entity-agent-intent/schema.mock";
import { AgentIntentCraftMismatchError } from "./errors";
import { decodeRawTransaction } from "./rawTransaction";

describe("decodeRawTransaction", () => {
  it("should decode an EVM craft from 0x-hex", () => {
    const bytes = decodeRawTransaction(mockEvmAgentIntentCraft().rawTransaction, "evm");

    expect(Buffer.from(bytes).toString("hex")).toBe(
      "02e70180843b9aca0084773594008252089400000000000000000000000000000000000000008080c0",
    );
  });

  it("should decode a Solana craft from base64, signature slot included", () => {
    const { rawTransaction } = mockSolanaAgentIntentCraft();

    const bytes = decodeRawTransaction(rawTransaction, "solana");

    expect(Buffer.from(bytes).toString("base64")).toBe(rawTransaction);
    expect(bytes[0]).toBe(1);
  });

  it.each([
    ["a Solana craft for an EVM signer", mockSolanaAgentIntentCraft().rawTransaction, "evm"],
    ["an EVM craft for a Solana signer", mockEvmAgentIntentCraft().rawTransaction, "solana"],
  ] as const)("should throw on %s", (_, rawTransaction, family) => {
    expect(() => decodeRawTransaction(rawTransaction, family)).toThrow(
      AgentIntentCraftMismatchError,
    );
  });
});
