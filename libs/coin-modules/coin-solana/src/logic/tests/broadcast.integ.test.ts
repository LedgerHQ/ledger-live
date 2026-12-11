import { createSolanaRpc, generateKeyPairSigner, signTransaction } from "@solana/kit";
import { legacyTransactionBytes, transferInstruction } from "../../__tests__/fixtures/transactions";
import { decodeTransaction, serializeTransaction } from "../../network/chain/transaction";
import { createApi } from "../../api";
import { solanaDefaults } from "../../config";
import type { SolanaContext } from "../../config";

const MAINNET_RPC_URL = "https://api.mainnet-beta.solana.com";

const api = createApi();
const context: SolanaContext = {
  config: async () => solanaDefaults.solana,
  logger: () => {},
};

describe("broadcast", () => {
  it("should reject an invalid transaction with a deserialization error", async () => {
    const invalidTx = Buffer.from("invalid-transaction-bytes").toString("base64");

    await expect(api.broadcast(context, invalidTx)).rejects.toThrow(/expected 64 bytes/i);
  });

  it("throws on insufficient funds", async () => {
    const rpc = createSolanaRpc(MAINNET_RPC_URL);
    const from = await generateKeyPairSigner();
    const {
      value: { blockhash },
    } = await rpc.getLatestBlockhash().send();
    const unsigned = legacyTransactionBytes({
      payer: from.address,
      blockhash,
      instructions: [transferInstruction(from.address, from.address, 1n)],
    });
    const signed = await signTransaction([from.keyPair], decodeTransaction(unsigned));
    const raw = Buffer.from(serializeTransaction(signed)).toString("base64");

    await expect(api.broadcast(context, raw)).rejects.toThrow(/Transaction simulation failed/);
  });
});
