import { SYSTEM_PROGRAM_ADDRESS } from "@solana-program/system";
import { AccountRole, address, getBase58Encoder } from "@solana/kit";
import {
  compileUnsignedTransaction,
  decodeMessage,
  decodeTransaction,
  getFirstInstruction,
  getFirstStaticAccount,
  getRecentBlockhash,
  getRequiredSigners,
  serializeTransaction,
  signatureBytes,
  withRecentBlockhash,
  withSignature,
} from "./transaction";

const PAYER = "HxCvgjSbF8HMt3fj8P3j49jmajNCMwKAqBu79HUDPtkM";
const CO_SIGNER = "Hj69wRzkrFuf1Nby4yzPEFHdsmQdMoVYjvDKZSLjZFEp";
const RECIPIENT = "AjmMiagw33Ad4WdPR3y2QWsDXaLxmsiSZEpMfpT1Q9uZ";
const OLD_BLOCKHASH = "8RgQBB8zzKkv4iuHMo5F9Ku3rRDGjXbQxd1FgiFzqQ97";
const NEW_BLOCKHASH = "EEbZs6DmDyDjucyYbo3LwVJU7pQYuVopYcYTSEZXskW3";
const LOOKUP_TABLE = "AjmMiagw33Ad4WdPR3y2QWsDXaLxmsiSZEpMfpT1Q9uZ";
const TRANSFER_DATA = Uint8Array.from([2, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0]);

const LEGACY_PARTNER_TX =
  "AQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAEDNzWs4isgmR+LEHY8ZcgBBLMnC4ckD1iuhSa2/Y+69I91oyGFaAZ/9w4srgx9KoqiHtPM6Vur7h4D6XVoSgrEhAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALt5JNk+MAN8BXYrlkxMEL1C/sM3+ZFYwZw4eofBOKp4BAgIAAQwCAAAAgJaYAAAAAAA=";
const V1_TX =
  "gQEAAQAAAADMSQ6SjNLjhzuzQ/yV2jMXnKYPTb9GwsNukSmdVdTmuQEC5IvdNmgZwhyUJ0IuhnzsDudAywLFWcA265wPkApgEc8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAECDAAAAAIAAADoAwAAAAAAAEH610qbrnhmDJP0YUcU3KB6WsCwYc3e01URupdUSSP3NyLxaWfi+6eGOTuxD1svmfseABS6cB7BfKFKeFFaEA8=";

function legacyTransfer(signers: string[]) {
  return serializeTransaction(
    compileUnsignedTransaction({
      payer: signers[0],
      blockhash: OLD_BLOCKHASH,
      instructions: [
        {
          programAddress: SYSTEM_PROGRAM_ADDRESS,
          accounts: [
            ...signers.slice(1).map(signer => ({
              address: address(signer),
              role: AccountRole.READONLY_SIGNER,
            })),
            { address: address(RECIPIENT), role: AccountRole.WRITABLE },
          ],
          data: TRANSFER_DATA,
        },
      ],
    }),
  );
}

const V0_PREFIX = 0x80;

function asV0(legacy: Uint8Array, lookupTables: Uint8Array[] = []): Uint8Array {
  const signatureSectionLength = 1 + 64 * legacy[0];
  return Uint8Array.from([
    ...legacy.subarray(0, signatureSectionLength),
    V0_PREFIX,
    ...legacy.subarray(signatureSectionLength),
    lookupTables.length,
    ...lookupTables.flatMap(table => [...table]),
  ]);
}

const LOOKUP_TABLE_ENTRY = Uint8Array.from([
  ...getBase58Encoder().encode(LOOKUP_TABLE),
  1,
  3,
  1,
  4,
]);

const SAMPLES: Array<[string, Uint8Array]> = [
  ["legacy", legacyTransfer([PAYER])],
  ["legacy with two signers", legacyTransfer([PAYER, CO_SIGNER])],
  ["legacy partner", Buffer.from(LEGACY_PARTNER_TX, "base64")],
  ["v0", asV0(legacyTransfer([PAYER]))],
  ["v0 with a lookup table", asV0(legacyTransfer([PAYER]), [LOOKUP_TABLE_ENTRY])],
  ["v1", Buffer.from(V1_TX, "base64")],
];

function differingOffsets(a: Uint8Array, b: Uint8Array): number[] {
  return Array.from(a).flatMap((byte, index) => (byte === b[index] ? [] : [index]));
}

describe("transaction helpers", () => {
  describe.each(SAMPLES)("%s transaction", (_name, bytes) => {
    it("encodes back to the bytes it decoded", () => {
      expect(serializeTransaction(decodeTransaction(bytes))).toEqual(bytes);
    });

    it("replaces the blockhash and nothing else", () => {
      const transaction = decodeTransaction(bytes);
      const replaced = withRecentBlockhash(transaction, NEW_BLOCKHASH);
      const encoded = serializeTransaction(replaced);
      const oldBlockhashOffset = Buffer.from(bytes).indexOf(
        Buffer.from(getBase58Encoder().encode(getRecentBlockhash(transaction))),
      );

      expect(getRecentBlockhash(replaced)).toBe(NEW_BLOCKHASH);
      expect(encoded).toHaveLength(bytes.length);
      expect(
        differingOffsets(bytes, encoded).every(
          offset => offset >= oldBlockhashOffset && offset < oldBlockhashOffset + 32,
        ),
      ).toBe(true);
    });
  });

  it("decodes each sample as the version it is named after", () => {
    expect(SAMPLES.map(([, bytes]) => decodeMessage(decodeTransaction(bytes)).version)).toEqual([
      "legacy",
      "legacy",
      "legacy",
      0,
      0,
      1,
    ]);
  });

  it("decodes the lookup table of a v0 transaction", () => {
    const [, bytes] = SAMPLES[4];

    expect(decodeMessage(decodeTransaction(bytes))).toMatchObject({
      addressTableLookups: [
        { lookupTableAddress: LOOKUP_TABLE, writableIndexes: [3], readonlyIndexes: [4] },
      ],
    });
  });

  it("reads the blockhash of each version", () => {
    expect(SAMPLES.map(([, bytes]) => getRecentBlockhash(decodeTransaction(bytes)))).toEqual([
      OLD_BLOCKHASH,
      OLD_BLOCKHASH,
      "49xM1QggKfcKj2ixPYyAgMfoD3oPne8Fj9WdCLjsLuMo",
      OLD_BLOCKHASH,
      OLD_BLOCKHASH,
      "EkSnNWid2cvwEVnVx9aBqawnmiCNiDgp3gUdkDPTKN1N",
    ]);
  });

  it("lists the required signers in the order of the message", () => {
    expect(getRequiredSigners(decodeTransaction(legacyTransfer([PAYER, CO_SIGNER])))).toEqual([
      PAYER,
      CO_SIGNER,
    ]);
  });

  it("puts a signature in the slot of its signer and leaves the others", () => {
    const transaction = decodeTransaction(legacyTransfer([PAYER, CO_SIGNER]));
    const signature = Buffer.alloc(64, 5);

    const signed = withSignature(transaction, CO_SIGNER, signature);

    expect(signatureBytes(signed)).toEqual([Buffer.alloc(64, 0), signature]);
    const reDecoded = decodeTransaction(serializeTransaction(signed));
    expect(signatureBytes(reDecoded)).toEqual([Buffer.alloc(64, 0), signature]);
  });

  it("keeps a signature that is not all zeros, whatever its fill", () => {
    const transaction = decodeTransaction(legacyTransfer([PAYER]));
    const placeholder = Buffer.alloc(64, 1);

    const signed = decodeTransaction(
      serializeTransaction(withSignature(transaction, PAYER, placeholder)),
    );

    expect(signatureBytes(signed)).toEqual([placeholder]);
  });

  it("refuses a signature that is not 64 bytes long", () => {
    const transaction = decodeTransaction(legacyTransfer([PAYER]));

    expect(() => withSignature(transaction, PAYER, Buffer.alloc(63, 5))).toThrow(
      "Signature must be 64 bytes long",
    );
  });

  it("refuses a signer that the transaction does not require", () => {
    const transaction = decodeTransaction(legacyTransfer([PAYER]));

    expect(() => withSignature(transaction, CO_SIGNER, Buffer.alloc(64, 5))).toThrow(
      `Can not add signature; \`${CO_SIGNER}\` is not required to sign this transaction`,
    );
  });

  it("reads the first static account", () => {
    expect(getFirstStaticAccount(decodeTransaction(legacyTransfer([PAYER, CO_SIGNER])))).toBe(
      PAYER,
    );
  });

  it("reads the first instruction of each version", () => {
    expect(SAMPLES.map(([, bytes]) => getFirstInstruction(decodeTransaction(bytes)))).toEqual([
      { programAddress: SYSTEM_PROGRAM_ADDRESS, data: TRANSFER_DATA },
      { programAddress: SYSTEM_PROGRAM_ADDRESS, data: TRANSFER_DATA },
      {
        programAddress: SYSTEM_PROGRAM_ADDRESS,
        data: Uint8Array.from([2, 0, 0, 0, 128, 150, 152, 0, 0, 0, 0, 0]),
      },
      { programAddress: SYSTEM_PROGRAM_ADDRESS, data: TRANSFER_DATA },
      { programAddress: SYSTEM_PROGRAM_ADDRESS, data: TRANSFER_DATA },
      {
        programAddress: SYSTEM_PROGRAM_ADDRESS,
        data: Uint8Array.from([2, 0, 0, 0, 232, 3, 0, 0, 0, 0, 0, 0]),
      },
    ]);
  });

  it("refuses bytes that are not a transaction", () => {
    expect(() => decodeTransaction(Buffer.from("dummy-tx"))).toThrow("expected 64 bytes");
  });
});
