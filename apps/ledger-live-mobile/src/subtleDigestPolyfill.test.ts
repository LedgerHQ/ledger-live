describe("crypto.subtle.digest polyfill on an engine without crypto.subtle", () => {
  const nativeCrypto = Object.getOwnPropertyDescriptor(globalThis, "crypto");
  let expoDigest: jest.Mock;

  beforeAll(() => {
    Object.defineProperty(globalThis, "crypto", { value: {}, configurable: true, writable: true });
    jest.isolateModules(() => {
      require("./subtleDigestPolyfill");
      expoDigest = require("expo-crypto").digest;
    });
  });

  afterAll(() => {
    if (nativeCrypto) Object.defineProperty(globalThis, "crypto", nativeCrypto);
  });

  beforeEach(() => expoDigest.mockClear());

  it("hashes with expo-crypto when given the algorithm name", async () => {
    const data = new Uint8Array([1, 2, 3]);

    await expect(globalThis.crypto.subtle.digest("SHA-256", data)).resolves.toBeInstanceOf(
      ArrayBuffer,
    );
    expect(expoDigest).toHaveBeenCalledWith("SHA-256", data);
  });

  it("hashes with expo-crypto when given an algorithm object", async () => {
    const data = new Uint8Array([4, 5]);

    await globalThis.crypto.subtle.digest({ name: "SHA-256" }, data);

    expect(expoDigest).toHaveBeenCalledWith("SHA-256", data);
  });
});
