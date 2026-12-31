import { Cbor, requestIdOf } from "@icp-sdk/core/agent";
import { Secp256k1KeyIdentity } from "@icp-sdk/core/identity/secp256k1";
import { concatBytes } from "@noble/hashes/utils.js";
import BigNumber from "bignumber.js";
import { createMockContext } from "../fixtures/config";
import { DEFAULT_TRANSFER_FEE } from "../tuning";
import { createUnsignedSendTransaction } from "../logic/buildTransaction";
import { deriveAddressFromPubkey, pubkeyToDer } from "../logic/crypto";
import { buildBroadcast } from "./broadcast";

const broadcast = buildBroadcast(createMockContext());

describe("Broadcast", () => {
  it("throws on insufficient funds", async () => {
    const identity = Secp256k1KeyIdentity.generate();
    const xpub = Buffer.from(new Uint8Array(identity.getPublicKey().toRaw())).toString("hex");
    const freshAddress = deriveAddressFromPubkey(xpub);
    const transaction = {
      amount: new BigNumber(100_000_000),
      recipient: freshAddress,
      fees: new BigNumber(DEFAULT_TRANSFER_FEE),
    } as any;
    const { unsignedTransaction } = createUnsignedSendTransaction(
      transaction,
      xpub,
      BigInt(DEFAULT_TRANSFER_FEE),
    );
    const domainSeparator = new TextEncoder().encode("\x0Aic-request");
    const rid = requestIdOf(unsignedTransaction);
    const sig = await identity.sign(concatBytes(domainSeparator, rid));
    const signatureRS = Buffer.from(sig);
    const callBody = {
      content: unsignedTransaction,
      sender_pubkey: pubkeyToDer(xpub),
      sender_sig: signatureRS,
    };
    const encodedSignedCallBlob = Buffer.from(Cbor.encode(callBody)).toString("hex");
    const transferRequestIdHex = Buffer.from(requestIdOf(unsignedTransaction)).toString("hex");

    await expect(
      broadcast({
        signedOperation: {
          operation: { extra: { memo: transaction.memo } },
          rawData: { encodedSignedCallBlob, transferRequestIdHex, methodName: "send" },
        },
      } as any),
    ).rejects.toThrow(/InsufficientFunds/);
  });
});
