import { webcrypto } from "node:crypto";
import { hex, nodeSubtle } from "../../fixtures/redaction";
import { createWebCryptoSigner } from "./hmacSigner";

const originalSubtle = Object.getOwnPropertyDescriptor(globalThis.crypto, "subtle");

function restoreSubtle(): void {
  if (originalSubtle) Object.defineProperty(globalThis.crypto, "subtle", originalSubtle);
  else Reflect.deleteProperty(globalThis.crypto, "subtle");
}

describe("createWebCryptoSigner", () => {
  afterEach(restoreSubtle);

  it("should give no signer when the page has no crypto.subtle", async () => {
    expect(globalThis.crypto.subtle).toBeUndefined();
    await expect(createWebCryptoSigner()).resolves.toBeNull();
  });

  it("should read crypto.subtle from the page by default", async () => {
    Object.defineProperty(globalThis.crypto, "subtle", {
      value: webcrypto.subtle,
      configurable: true,
    });
    const sign = await createWebCryptoSigner();
    const digest = await (sign as NonNullable<typeof sign>)(Uint8Array.from([1, 2, 3]));
    expect(digest).toBeInstanceOf(Uint8Array);
    expect(digest).toHaveLength(32);
  });

  it("should create a non-extractable HMAC-SHA-256 signing key", async () => {
    const subtle = nodeSubtle();
    const generateKey = jest.spyOn(subtle, "generateKey");
    await createWebCryptoSigner(subtle);
    expect(generateKey).toHaveBeenCalledWith(
      { name: "HMAC", hash: "SHA-256", length: 256 },
      false,
      ["sign"],
    );
    generateKey.mockRestore();
  });

  it("should sign deterministically with one key and differently with two keys", async () => {
    const message = Uint8Array.from([0x01, 0xe0, 0x02]);
    const first = (await createWebCryptoSigner(nodeSubtle())) as NonNullable<
      Awaited<ReturnType<typeof createWebCryptoSigner>>
    >;
    const second = (await createWebCryptoSigner(nodeSubtle())) as NonNullable<
      Awaited<ReturnType<typeof createWebCryptoSigner>>
    >;
    const firstDigest = hex(await first(message));
    expect(hex(await first(message))).toBe(firstDigest);
    expect(hex(await second(message))).not.toBe(firstDigest);
  });
});
