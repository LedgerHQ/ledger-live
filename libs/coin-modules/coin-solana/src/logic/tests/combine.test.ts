import {
  legacyTransactionBytes,
  toV0,
  transferInstruction,
} from "../../__tests__/fixtures/transactions";
import {
  decodeTransaction,
  serializeTransaction,
  signatureBytes,
} from "../../network/chain/transaction";
import { combine } from "../combine";

const TEST_ADDRESS = "HxCvgjSbF8HMt3fj8P3j49jmajNCMwKAqBu79HUDPtkM";
const TEST_PARTNER = "AjmMiagw33Ad4WdPR3y2QWsDXaLxmsiSZEpMfpT1Q9uZ";
const TEST_BLOCKHASH = "EEbZs6DmDyDjucyYbo3LwVJU7pQYuVopYcYTSEZXskW3";

/** A partner pays the fees (index 0) and TEST_ADDRESS signs second, as in a gasless swap. */
function makeCoSignedTx(): string {
  const legacy = legacyTransactionBytes({
    payer: TEST_PARTNER,
    blockhash: TEST_BLOCKHASH,
    instructions: [transferInstruction(TEST_ADDRESS, TEST_PARTNER, 1n)],
  });
  return Buffer.from(toV0(legacy)).toString("base64");
}

const NO_ACCOUNT_TX = Buffer.concat([
  Buffer.from([0, 0, 0, 0, 0]),
  Buffer.alloc(32, 7),
  Buffer.from([0]),
]).toString("base64");

function makeSerializedTx(payerKey: string = TEST_ADDRESS): string {
  return Buffer.from(
    legacyTransactionBytes({ payer: payerKey, blockhash: TEST_BLOCKHASH }),
  ).toString("base64");
}

function decode(base64: string) {
  return decodeTransaction(Buffer.from(base64, "base64"));
}

describe("combine", () => {
  it("should inject signature using first account key", () => {
    const txBase64 = makeSerializedTx();
    const signature = Buffer.alloc(64, 2).toString("hex");

    const result = combine(txBase64, [signature]);

    const deserialized = decode(result);
    expect(signatureBytes(deserialized)).toHaveLength(1);
    expect(Buffer.from(signatureBytes(deserialized)[0]).toString("hex")).toBe(signature);
  });

  it("places the signature in the signer's slot when a partner pays the fees", () => {
    const signature = Buffer.alloc(64, 2).toString("hex");

    const result = combine(makeCoSignedTx(), [signature], TEST_ADDRESS);

    const deserialized = decode(result);
    expect(signatureBytes(deserialized)).toHaveLength(2);
    expect(Buffer.from(signatureBytes(deserialized)[1]).toString("hex")).toBe(signature);
    expect(Buffer.from(signatureBytes(deserialized)[0]).equals(Buffer.alloc(64))).toBe(true);
  });

  it("places the signature in the signer's slot when the signer pays the fees", () => {
    const signature = Buffer.alloc(64, 2).toString("hex");

    const result = combine(makeSerializedTx(), [signature], TEST_ADDRESS);

    const deserialized = decode(result);
    expect(Buffer.from(signatureBytes(deserialized)[0]).toString("hex")).toBe(signature);
  });

  it("refuses a signer the transaction does not require", () => {
    const signature = Buffer.alloc(64, 2).toString("hex");

    expect(() =>
      combine(makeCoSignedTx(), [signature], "3Mc6bGBhgRyT5RMa2Cfkp3BD2TXFoaVaKzDrKJLemnaZ"),
    ).toThrow("not required to sign");
  });

  it("should throw for transaction with no account keys", () => {
    const signature = Buffer.alloc(64, 1).toString("hex");

    expect(() => combine(NO_ACCOUNT_TX, [signature])).toThrow("Transaction has no account keys");
  });

  it("should throw for signature with wrong length", () => {
    const txBase64 = makeSerializedTx();
    const shortSignature = Buffer.alloc(32, 1).toString("hex");

    expect(() => combine(txBase64, [shortSignature])).toThrow("Invalid signature length");
  });

  it("should produce a valid re-serializable transaction", () => {
    const txBase64 = makeSerializedTx();
    const signature = Buffer.alloc(64, 0xab).toString("hex");

    const result = combine(txBase64, [signature]);

    const roundTrip = decode(result);
    expect(signatureBytes(roundTrip)).toHaveLength(1);
    const reEncoded = Buffer.from(serializeTransaction(roundTrip)).toString("base64");
    expect(reEncoded).toBe(result);
  });
});
