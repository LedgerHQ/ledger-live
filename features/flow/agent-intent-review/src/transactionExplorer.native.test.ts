import {
  mockAgentIntentRecord,
  mockEvmSendOperation,
  mockSolanaSendOperation,
  mockSwapOperation,
} from "@domain/entity-agent-intent/schema.mock";
import { transactionExplorerUrl } from "./transactionExplorer";

const SOLANA_SIGNATURE =
  "5VERv8NMvzbJMEkV8xnrLkEaWRtSz9CosKDYjCJjBRnbJLgp8uirBgmQpjKhoR4tjF3ZpRzrFmBV6UjKdiSZkQUW";
const EVM_HASH = "0x5c504ed432cb51138bcf09aa5e8a410dd4a1e204ef84bfed1be16dfba1b22060";

describe("transactionExplorerUrl", () => {
  it("should link a Solana transaction to the Solana explorer", () => {
    const record = mockAgentIntentRecord({
      intent: mockSolanaSendOperation(),
      context: { transactionId: SOLANA_SIGNATURE },
    });

    expect(transactionExplorerUrl(record)).toBe(
      `https://explorer.solana.com/tx/${SOLANA_SIGNATURE}`,
    );
  });

  it("should link an Ethereum swap to Etherscan", () => {
    const record = mockAgentIntentRecord({
      intent: mockSwapOperation(),
      context: { transactionId: EVM_HASH },
    });

    expect(transactionExplorerUrl(record)).toBe(`https://etherscan.io/tx/${EVM_HASH}`);
  });

  it("should not link a request before its transaction is known", () => {
    expect(transactionExplorerUrl(mockAgentIntentRecord({ intent: mockEvmSendOperation() }))).toBe(
      undefined,
    );
  });

  it("should link the transaction id given before the request knows it", () => {
    const record = mockAgentIntentRecord({ intent: mockSwapOperation() });

    expect(transactionExplorerUrl(record, EVM_HASH)).toBe(`https://etherscan.io/tx/${EVM_HASH}`);
  });

  it("should not link a transaction on a network the app does not know", () => {
    const record = mockAgentIntentRecord({
      intent: mockEvmSendOperation({ network: "unknown_chain" }),
      context: { transactionId: EVM_HASH },
    });

    expect(transactionExplorerUrl(record)).toBeUndefined();
  });
});
