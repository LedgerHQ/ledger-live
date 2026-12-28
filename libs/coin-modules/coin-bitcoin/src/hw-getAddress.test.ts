import { getCryptoCurrencyById } from "@ledgerhq/ledger-wallet-framework/currencies";
import {
  getDerivationScheme,
  runDerivationScheme,
} from "@ledgerhq/ledger-wallet-framework/derivation";
import type { DerivationMode } from "@ledgerhq/types-live";
import { TEST_LOGGER } from "./__tests__/fixtures/coinConfig";
import { createFixtureAccount, mockSigner } from "./fixtures/common.fixtures";
import account from "./account";
import { CASHADDR_GET_ADDRESS_PARAMS } from "./getAddressParams";
import resolver from "./hw-getAddress";
import type { AddressFormat, BitcoinAddress, SignerContext } from "./signer";

const PATH = "84'/0'/0'/0/0";
const UNRECOGNIZED_PURPOSE_PATH = "1'/0'/0'/0/0";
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
      derivationMode: "native_segwit",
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
      derivationMode: "native_segwit",
    });

    expect(result).toEqual({ address: ADDRESS, path: PATH, publicKey: PUBLIC_KEY });
  });

  it.each<[DerivationMode, string, AddressFormat]>([
    ["", "44'/0'/0'/0/0", "legacy"],
    ["segwit", "49'/0'/0'/0/0", "p2sh"],
    ["native_segwit", "84'/0'/0'/0/0", "bech32"],
    ["taproot", "86'/0'/0'/0/0", "bech32m"],
  ])(
    "asks the signer for the %j derivation mode on the path %s in the %s format",
    async (derivationMode, path, format) => {
      const { signerContext, calls } = signerReturning(derivedAddress);

      await resolver(signerContext, TEST_LOGGER)("device", {
        currency: bitcoin,
        path,
        derivationMode,
      });

      expect(calls).toEqual([[path, { verify: false, format }]]);
    },
  );

  describe("without a derivation mode", () => {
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

    it("falls back to legacy when the purpose is not recognized", async () => {
      const { signerContext, calls } = signerReturning(derivedAddress);

      await resolver(signerContext, TEST_LOGGER)("device", { currency: bitcoin, path: "1'/0'/0'" });

      expect(calls).toEqual([["1'/0'/0'", { verify: false, format: "legacy" }]]);
    });
  });

  it("falls back to the format of the derivation mode when the purpose is not recognized", async () => {
    const { signerContext, calls } = signerReturning(derivedAddress);

    await resolver(signerContext, TEST_LOGGER)("device", {
      currency: bitcoin,
      path: "1'/0'/0'",
      derivationMode: "native_segwit",
    });

    expect(calls).toEqual([["1'/0'/0'", { verify: false, format: "bech32" }]]);
  });

  it("keeps the cashaddr format of the cashaddr derivation mode on a purpose 44 path", async () => {
    const { signerContext, calls } = signerReturning(derivedAddress);

    await resolver(signerContext, TEST_LOGGER)("device", {
      currency: bitcoin,
      path: "44'/145'/0'/0/0",
      derivationMode: "cashaddr",
    });

    expect(calls).toEqual([["44'/145'/0'/0/0", { verify: false, format: "cashaddr" }]]);
  });

  it("forces cashaddr over the purpose of the path", async () => {
    const { signerContext, calls } = signerReturning(derivedAddress);

    await resolver(signerContext, TEST_LOGGER)("device", {
      ...CASHADDR_GET_ADDRESS_PARAMS,
      currency: bitcoin,
      path: "44'/145'/0'/0/0",
      derivationMode: "",
    });

    expect(calls).toEqual([["44'/145'/0'/0/0", { verify: false, format: "cashaddr" }]]);
  });

  it("asks a Bitcoin Cash account for cashaddr, as receive and the app check do", async () => {
    const { signerContext, calls } = signerReturning(derivedAddress);
    const bitcoinCash = getCryptoCurrencyById("bitcoin_cash");

    await resolver(signerContext, TEST_LOGGER)("device", {
      ...account.injectGetAddressParams({ ...createFixtureAccount(), currency: bitcoinCash }),
      currency: bitcoinCash,
      path: "44'/145'/0'/0/0",
      derivationMode: "",
    });

    expect(calls).toEqual([["44'/145'/0'/0/0", { verify: false, format: "cashaddr" }]]);
  });

  it("keeps the legacy format of a Bitcoin Cash path without the account params, as scan does", async () => {
    const { signerContext, calls } = signerReturning(derivedAddress);

    await resolver(signerContext, TEST_LOGGER)("device", {
      currency: getCryptoCurrencyById("bitcoin_cash"),
      path: "44'/145'/0'/0/0",
      derivationMode: "",
    });

    expect(calls).toEqual([["44'/145'/0'/0/0", { verify: false, format: "legacy" }]]);
  });

  it("adds no params to a Bitcoin account", () => {
    expect(account.injectGetAddressParams(createFixtureAccount())).toBeUndefined();
  });

  it.each<DerivationMode>(["", "unsplit", "segwit", "segwit_unsplit", "native_segwit", "taproot"])(
    "picks the same format from the path of the %j derivation mode as from the mode alone",
    async derivationMode => {
      const path = runDerivationScheme(
        getDerivationScheme({ derivationMode, currency: bitcoin }),
        bitcoin,
      );
      const fromPath = signerReturning(derivedAddress);
      const fromModeAlone = signerReturning(derivedAddress);

      await resolver(fromPath.signerContext, TEST_LOGGER)("device", { currency: bitcoin, path });
      await resolver(fromModeAlone.signerContext, TEST_LOGGER)("device", {
        currency: bitcoin,
        path: UNRECOGNIZED_PURPOSE_PATH,
        derivationMode,
      });

      expect(fromPath.calls[0][1]).toEqual(fromModeAlone.calls[0][1]);
    },
  );

  it("asks the signer to verify the address on the device when requested", async () => {
    const { signerContext, calls } = signerReturning(derivedAddress);

    await resolver(signerContext, TEST_LOGGER)("device", {
      currency: bitcoin,
      path: PATH,
      derivationMode: "native_segwit",
      verify: true,
    });

    expect(calls).toEqual([[PATH, { verify: true, format: "bech32" }]]);
  });

  it("lets the path purpose win over a contradicting derivation mode", async () => {
    const { signerContext, calls } = signerReturning(derivedAddress);

    await resolver(signerContext, TEST_LOGGER)("device", {
      currency: bitcoin,
      path: "84'/0'/0'/0/0",
      derivationMode: "taproot",
    });

    expect(calls).toEqual([["84'/0'/0'/0/0", { verify: false, format: "bech32" }]]);
  });

  it.each(["invalid format", "Unsupported address format"])(
    "reports an unsupported derivation when the signer fails with %j",
    async message => {
      const { signerContext } = signerReturning(() => Promise.reject(new Error(message)));

      await expect(
        resolver(signerContext, TEST_LOGGER)("device", {
          currency: bitcoin,
          path: PATH,
          derivationMode: "taproot",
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
        derivationMode: "taproot",
      }),
    ).rejects.toBe(failure);
  });
});
