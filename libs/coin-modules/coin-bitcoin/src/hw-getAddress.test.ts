import { getCryptoCurrencyById } from "@ledgerhq/ledger-wallet-framework/currencies";
import { TEST_LOGGER } from "./__tests__/fixtures/coinConfig";
import { mockSigner } from "./fixtures/common.fixtures";
import resolver from "./hw-getAddress";
import type { AddressFormat, BitcoinAddress, SignerContext } from "./signer";

const PATH = "84'/0'/0'/0/0";
const ADDRESS = "bc1qhh568mfmwu7ymvwhu5e4mttpfg4ehxfpvhjs64";
const PUBLIC_KEY = "04c621f37493d99f39ca12fb02ba7fe1687b1650b875dcb6733f386a98958e65";
const CHAIN_CODE = "a45d311c31a80bf06cc38d8ed7934bd1e8a7b2d48b2868a70258a86e094bacfb";

const bitcoin = getCryptoCurrencyById("bitcoin");

type SignerCall = [string, { verify?: boolean; format?: AddressFormat } | undefined];

const signerReturning = (
  result: () => Promise<BitcoinAddress>,
): { signerContext: SignerContext; calls: SignerCall[] } => {
  const calls: SignerCall[] = [];
  const signerContext: SignerContext = (_deviceId, _currency, fn) =>
    fn({
      ...mockSigner,
      getWalletPublicKey: (path, opts) => {
        calls.push([path, opts]);
        return result();
      },
    });
  return { signerContext, calls };
};

const derivedAddress = (): Promise<BitcoinAddress> =>
  Promise.resolve({ bitcoinAddress: ADDRESS, publicKey: PUBLIC_KEY, chainCode: CHAIN_CODE });

describe("bitcoin address resolver", () => {
  it("returns the address, the path, the public key and the chain code of the signer", async () => {
    const { signerContext } = signerReturning(derivedAddress);

    const result = await resolver(signerContext, TEST_LOGGER)("device", {
      currency: bitcoin,
      path: PATH,
    });

    expect(result).toEqual({
      address: ADDRESS,
      path: PATH,
      publicKey: PUBLIC_KEY,
      chainCode: CHAIN_CODE,
    });
  });

  it("omits the chain code when the signer returns none", async () => {
    const { signerContext } = signerReturning(() =>
      Promise.resolve({ bitcoinAddress: ADDRESS, publicKey: PUBLIC_KEY, chainCode: "" }),
    );

    const result = await resolver(signerContext, TEST_LOGGER)("device", {
      currency: bitcoin,
      path: PATH,
    });

    expect(result).toEqual({ address: ADDRESS, path: PATH, publicKey: PUBLIC_KEY });
  });

  describe("format from the path purpose", () => {
    it.each<[string, AddressFormat]>([
      ["44'/0'/0'/0/0", "legacy"],
      ["49'/0'/0'/0/0", "p2sh"],
      ["84'/0'/0'/0/0", "bech32"],
      ["86'/0'/0'/0/0", "bech32m"],
      ["m/84'/0'/0'/0/0", "bech32"],
      ["84h/0h/0h/0/0", "bech32"],
      ["m/86h/0h/0h/0/0", "bech32m"],
    ])("derives the format of path %s from its purpose: %s", async (path, format) => {
      const { signerContext, calls } = signerReturning(derivedAddress);

      await resolver(signerContext, TEST_LOGGER)("device", { currency: bitcoin, path });

      expect(calls).toEqual([[path, { verify: false, format }]]);
    });

    it("rejects a path whose purpose is not recognized", async () => {
      const { signerContext, calls } = signerReturning(derivedAddress);

      await expect(
        resolver(signerContext, TEST_LOGGER)("device", { currency: bitcoin, path: "1'/0'/0'" }),
      ).rejects.toMatchObject({ name: "UnsupportedDerivation" });
      expect(calls).toEqual([]);
    });
  });

  it("forces cashaddr over the purpose of the path", async () => {
    const { signerContext, calls } = signerReturning(derivedAddress);

    await resolver(signerContext, TEST_LOGGER)("device", {
      currency: bitcoin,
      path: "44'/145'/0'/0/0",
      forceFormat: "cashaddr",
    });

    expect(calls).toEqual([["44'/145'/0'/0/0", { verify: false, format: "cashaddr" }]]);
  });

  it("asks the signer to verify the address on the device when requested", async () => {
    const { signerContext, calls } = signerReturning(derivedAddress);

    await resolver(signerContext, TEST_LOGGER)("device", {
      currency: bitcoin,
      path: PATH,
      verify: true,
    });

    expect(calls).toEqual([[PATH, { verify: true, format: "bech32" }]]);
  });

  it("rejects an unknown forced format instead of showing another address", async () => {
    const { signerContext, calls } = signerReturning(derivedAddress);

    await expect(
      resolver(signerContext, TEST_LOGGER)("device", {
        currency: bitcoin,
        path: PATH,
        forceFormat: "unknown",
      }),
    ).rejects.toThrow("Unsupported address format unknown");
    expect(calls).toEqual([]);
  });

  it("forces the requested format over the one of the path", async () => {
    const { signerContext, calls } = signerReturning(derivedAddress);

    await resolver(signerContext, TEST_LOGGER)("device", {
      currency: bitcoin,
      path: PATH,
      forceFormat: "legacy",
    });

    expect(calls).toEqual([[PATH, { verify: false, format: "legacy" }]]);
  });

  it.each(["invalid format", "Unsupported address format"])(
    "reports an unsupported derivation when the signer fails with %j",
    async message => {
      const { signerContext } = signerReturning(() => Promise.reject(new Error(message)));

      await expect(
        resolver(signerContext, TEST_LOGGER)("device", {
          currency: bitcoin,
          path: PATH,
        }),
      ).rejects.toMatchObject({ name: "UnsupportedDerivation" });
    },
  );

  it("rethrows any other signer failure", async () => {
    const failure = new Error("device locked");
    const { signerContext } = signerReturning(() => Promise.reject(failure));

    await expect(
      resolver(signerContext, TEST_LOGGER)("device", {
        currency: bitcoin,
        path: PATH,
      }),
    ).rejects.toBe(failure);
  });
});
