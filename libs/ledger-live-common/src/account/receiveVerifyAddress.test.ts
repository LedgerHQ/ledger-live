import { getCryptoCurrencyById } from "@ledgerhq/ledger-wallet-framework/currencies";
import {
  getDerivationScheme,
  runDerivationScheme,
  type GetAddressOptions,
} from "@ledgerhq/ledger-wallet-framework/derivation";
import bitcoinResolver from "@ledgerhq/coin-bitcoin/hw-getAddress";
import type { AddressFormat, BitcoinSigner } from "@ledgerhq/coin-bitcoin/signer";
import { TezosCurves } from "@ledgerhq/hw-app-tezos";
import type { DerivationMode } from "@ledgerhq/types-live";
import { AddressSchema } from "@domain/entity-network";
import { DerivationPathSchema, toDescriptorPath } from "@domain/entity-derivation-path";
import tezosResolver from "../families/tezos/getAddress";
import type { TezosSigner } from "../families/tezos/types";
import { buildEnsureAppReadyInput } from "../device/use-cases/ensureAppReady/buildEnsureAppReadyInput";
import { registerAllCoins } from "../coin-modules/load-all-coins";
import {
  toReceiveVerifyAddressOptions,
  toReceiveVerifyInitializationParams,
} from "./receiveVerifyAddress";

registerAllCoins();

const deviceAccount = (id: string) => ({ currency: getCryptoCurrencyById(id), accountName: id });
const ethereum = deviceAccount("ethereum");
const address = AddressSchema.parse("0x71C7656EC7ab88b098defB751B7401B5f6d8976F");
const path = DerivationPathSchema.parse("m/44h/60h/0h/0/0");
const shown = { type: "address", path, address } as const;

const shielded = {
  type: "shieldedAddress",
  path: DerivationPathSchema.parse("m/32h/133h/0h"),
  address: AddressSchema.parse("u1shieldedaddress"),
} as const;

const transparent = {
  type: "address",
  address: AddressSchema.parse("t1Transparent"),
  path: DerivationPathSchema.parse("m/44h/133h/1h/0/7"),
} as const;
const zcash = {
  ...deviceAccount("zcash"),
  receive: {
    address: transparent.address,
    verification: transparent,
    shielded: { address: shielded.address, verification: shielded },
  },
};

describe("toReceiveVerifyAddressOptions", () => {
  it("asks the device to show the address at the verification path", async () => {
    await expect(toReceiveVerifyAddressOptions(ethereum, shown)).resolves.toEqual({
      currency: expect.objectContaining({ id: "ethereum" }),
      path: "44'/60'/0'/0/0",
      verify: true,
    });
  });

  it("asks a Bitcoin Cash device for its cashaddr address, as the receive bridge does", async () => {
    const bch = deviceAccount("bitcoin_cash");
    await expect(
      toReceiveVerifyAddressOptions(bch, {
        type: "address",
        path: DerivationPathSchema.parse("m/44h/145h/0h/0/0"),
        address: AddressSchema.parse("qp3wjpa3"),
      }),
    ).resolves.toMatchObject({ currency: { id: "bitcoin_cash" }, cashaddr: true });
  });

  it("asks the device for the shielded address at the account's transparent path", async () => {
    await expect(toReceiveVerifyAddressOptions(zcash, shielded)).resolves.toEqual({
      currency: expect.objectContaining({ id: "zcash" }),
      path: "44'/133'/1'/0/7",
      shielded: true,
      verify: true,
    });
  });

  it("asks a Bitcoin account for its plain address, without any cashaddr or shielded param", async () => {
    const btc = deviceAccount("bitcoin");
    const options = await toReceiveVerifyAddressOptions(btc, {
      type: "address",
      path: DerivationPathSchema.parse("m/84h/0h/0h/0/0"),
      address: AddressSchema.parse("bc1qaddress"),
    });
    expect(options).not.toHaveProperty("cashaddr");
    expect(options).not.toHaveProperty("shielded");
  });

  it("refuses a shielded address on a family that cannot show one", async () => {
    await expect(
      toReceiveVerifyAddressOptions(ethereum, { ...shielded, address: shown.address }),
    ).rejects.toThrow("evm cannot show a shielded address");
  });

  it("asks nothing for an address the device is given", async () => {
    await expect(
      toReceiveVerifyAddressOptions(ethereum, { ...shown, type: "addressConfirmation" }),
    ).resolves.toBeUndefined();
  });

  it("asks nothing for a key", async () => {
    await expect(
      toReceiveVerifyAddressOptions(ethereum, { type: "publicKey", path, publicKey: "302a" }),
    ).resolves.toBeUndefined();
  });
});

describe("toReceiveVerifyAddressOptions without the account's derivation mode", () => {
  const accountAt = (currencyId: string, derivationMode: DerivationMode) => {
    const currency = getCryptoCurrencyById(currencyId);
    const freshAddressPath = runDerivationScheme(
      getDerivationScheme({ derivationMode, currency }),
      currency,
      { account: 2 },
    );
    return {
      ...deviceAccount(currencyId),
      freshAddress: "deviceAddress",
      derivationMode,
      freshAddressPath,
    };
  };

  const verifyOptions = (account: ReturnType<typeof accountAt>) =>
    toReceiveVerifyAddressOptions(account, {
      type: "address",
      path: toDescriptorPath(account.freshAddressPath),
      address: AddressSchema.parse(account.freshAddress),
    });

  const withAccountMode = (options: GetAddressOptions, derivationMode: DerivationMode) => ({
    ...options,
    derivationMode,
  });

  it.each<[DerivationMode, number]>([
    ["tezbox", TezosCurves.ED25519],
    ["tezosSecp256k1", TezosCurves.SECP256K1],
  ])(
    "makes the Tezos device show the %j address on the same curve as with the mode",
    async (derivationMode, curve) => {
      const getAddress = jest.fn().mockResolvedValue({ address: "tz", publicKey: "00" });
      const signer: TezosSigner = { getAddress, signOperation: jest.fn() };
      const resolve = tezosResolver((_deviceId, fn) => fn(signer));
      const account = accountAt("tezos", derivationMode);
      const options = await verifyOptions(account);

      await resolve("device", options);
      await resolve("device", withAccountMode(options, derivationMode));

      const [withoutMode, withMode] = getAddress.mock.calls;
      expect(withoutMode).toEqual(withMode);
      expect(withoutMode).toEqual([account.freshAddressPath, { verify: true, curve }]);
    },
  );

  it.each<[string, DerivationMode, AddressFormat]>([
    ["bitcoin", "", "legacy"],
    ["bitcoin", "segwit", "p2sh"],
    ["bitcoin", "native_segwit", "bech32"],
    ["bitcoin", "taproot", "bech32m"],
    ["bitcoin_cash", "", "cashaddr"],
    ["bitcoin_cash", "unsplit", "cashaddr"],
    ["bitcoin_cash", "cashaddr", "cashaddr"],
  ])(
    "makes the %s device show the %j address in the same format as with the mode",
    async (currencyId, derivationMode, format) => {
      const getWalletPublicKey = jest
        .fn()
        .mockResolvedValue({ bitcoinAddress: "addr", publicKey: "04", chainCode: "" });
      const signer: BitcoinSigner = {
        getWalletXpub: jest.fn(),
        getWalletPublicKey,
        signMessage: jest.fn(),
        splitTransaction: jest.fn(),
        createPaymentTransaction: jest.fn(),
      };
      const resolve = bitcoinResolver((_deviceId, _currency, fn) => fn(signer), jest.fn());
      const account = accountAt(currencyId, derivationMode);
      const options = await verifyOptions(account);

      await resolve("device", options);
      await resolve("device", withAccountMode(options, derivationMode));

      const [withoutMode, withMode] = getWalletPublicKey.mock.calls;
      expect(withoutMode).toEqual(withMode);
      expect(withoutMode).toEqual([account.freshAddressPath, { verify: true, format }]);
    },
  );
});

describe("toReceiveVerifyInitializationParams", () => {
  it("derives the address shown at its exact path before displaying it", async () => {
    const input = await buildEnsureAppReadyInput(
      await toReceiveVerifyInitializationParams(ethereum, shown),
    );
    expect(input.requiresDerivation).toEqual({ currencyId: "ethereum", path: "44'/60'/0'/0/0" });
    expect(input.expectedAccount?.acceptableDerivedAddresses).toEqual([shown.address]);
  });

  it("uses the same cashaddr format for the silent BCH request", async () => {
    const bch = deviceAccount("bitcoin_cash");
    const input = await buildEnsureAppReadyInput(
      await toReceiveVerifyInitializationParams(bch, {
        type: "address",
        path: DerivationPathSchema.parse("m/44h/145h/1h/0/8"),
        address: AddressSchema.parse("qp3wjpa3"),
      }),
    );
    expect(input.requiresDerivation).toEqual({
      currencyId: "bitcoin_cash",
      path: "44'/145'/1'/0/8",
      getAddressParams: { cashaddr: true },
    });
    expect(input.expectedAccount?.acceptableDerivedAddresses).toEqual(["qp3wjpa3"]);
  });

  it("checks only the transparent address at its device path before displaying a shielded address", async () => {
    const input = await buildEnsureAppReadyInput(
      await toReceiveVerifyInitializationParams(zcash, shielded),
    );
    expect(input.requiresDerivation).toEqual({ currencyId: "zcash", path: "44'/133'/1'/0/7" });
    expect(input.expectedAccount?.acceptableDerivedAddresses).toEqual([transparent.address]);
  });

  it("rejects a shielded selection after the receive data has changed", async () => {
    await expect(
      toReceiveVerifyInitializationParams(zcash, {
        ...shielded,
        address: AddressSchema.parse("u1other"),
      }),
    ).rejects.toThrow("must match the receive data");
  });

  it("rejects shielded verification when its transparent device identity is missing", async () => {
    const account = { ...zcash, receive: { ...zcash.receive, verification: undefined } };
    await expect(toReceiveVerifyInitializationParams(account, shielded)).rejects.toThrow(
      "Missing transparent verification",
    );
  });
});
