import {
  bitcoinFamilyAccountGetAddressLogic,
  bitcoinFamilyAccountGetAddressesLogic,
  bitcoinFamilyAccountGetPublicKeyLogic,
  bitcoinFamilyAccountGetXPubLogic,
} from "../bitcoin";
import * as converters from "../../converters";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { setCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import { getWalletAccount } from "@ledgerhq/coin-bitcoin/getWalletAccount";
import type { Account } from "@ledgerhq/types-live";
import type { WalletAPIContext } from "../context";
import { createContextContainingAccountId, createFixtureAccount } from "./testHelpers";

jest.mock("../../converters", () => ({
  ...jest.requireActual("../../converters"),
  getAccountIdFromWalletAccountId: jest.fn(),
  accountToWalletAPIAccount: jest.fn(),
}));

jest.mock("@ledgerhq/coin-bitcoin/getWalletAccount", () => ({
  getWalletAccount: jest.fn(),
}));

setCryptoAssetsStore({
  findTokenById: async () => undefined,
  findTokenByAddressInCurrency: async () => undefined,
  getTokensSyncHash: async () => "",
});

const mockedGetAccountIdFromWalletAccountId = jest.mocked(
  converters.getAccountIdFromWalletAccountId,
);
const mockedGetWalletAccount = jest.mocked(getWalletAccount);

// Zcash is presented to live apps as a bitcoin-family currency: the bitcoin-family methods
// serve its accounts the same way.
describe("bitcoin-family methods on a zcash account", () => {
  const tracking = {
    bitcoinFamilyAccountAddressRequested: jest.fn(),
    bitcoinFamilyAccountAddressFail: jest.fn(),
    bitcoinFamilyAccountAddressSuccess: jest.fn(),
    bitcoinFamilyAccountPublicKeyRequested: jest.fn(),
    bitcoinFamilyAccountPublicKeyFail: jest.fn(),
    bitcoinFamilyAccountPublicKeySuccess: jest.fn(),
    bitcoinFamilyAccountXpubRequested: jest.fn(),
    bitcoinFamilyAccountXpubFail: jest.fn(),
    bitcoinFamilyAccountXpubSuccess: jest.fn(),
    bitcoinFamilyAccountAddressesRequested: jest.fn(),
    bitcoinFamilyAccountAddressesFail: jest.fn(),
    bitcoinFamilyAccountAddressesSuccess: jest.fn(),
  };

  const zcashAccount = {
    ...createFixtureAccount("14", getCryptoCurrencyById("zcash")),
    derivationMode: "",
    freshAddress: "t1ZcashFreshAddress",
    freshAddressPath: "44'/133'/0'/0/0",
  } as Account;

  const context: WalletAPIContext = {
    ...createContextContainingAccountId({ tracking, accountsParams: [] }),
    accounts: [zcashAccount],
  };

  const zcashWalletAccount = {
    params: { path: "44'/133'", index: 0 },
    xpub: {
      derivationMode: "",
      xpub: "testxpub",
      crypto: {
        getAddress: jest.fn(),
        getPubkeyAt: jest.fn().mockReturnValue(Buffer.from("zcashPubkey")),
      },
      getXpubAddresses: jest.fn().mockResolvedValue([
        { account: 0, index: 0, address: "t1ZcashReceive0" },
        { account: 1, index: 0, address: "t1ZcashChange0" },
      ]),
      storage: { getAddressUnspentUtxos: jest.fn().mockReturnValue([]) },
    },
  } as unknown as ReturnType<typeof getWalletAccount>;

  const walletAccountId = "806ea21d-f5f0-425a-add3-39d4b78209f1";

  beforeEach(() => {
    jest.clearAllMocks();
    mockedGetAccountIdFromWalletAccountId.mockReturnValueOnce(zcashAccount.id);
  });

  it("returns the fresh transparent address", async () => {
    await expect(bitcoinFamilyAccountGetAddressLogic(context, walletAccountId)).resolves.toEqual(
      "t1ZcashFreshAddress",
    );
    expect(tracking.bitcoinFamilyAccountAddressSuccess).toHaveBeenCalledTimes(1);
    expect(tracking.bitcoinFamilyAccountAddressFail).not.toHaveBeenCalled();
  });

  it("returns the public key at the fresh address path", async () => {
    mockedGetWalletAccount.mockReturnValueOnce(zcashWalletAccount);

    await expect(bitcoinFamilyAccountGetPublicKeyLogic(context, walletAccountId)).resolves.toEqual(
      Buffer.from("zcashPubkey").toString("hex"),
    );
    expect(zcashWalletAccount.xpub.crypto.getPubkeyAt).toHaveBeenCalledWith("testxpub", 0, 0);
    expect(tracking.bitcoinFamilyAccountPublicKeySuccess).toHaveBeenCalledTimes(1);
    expect(tracking.bitcoinFamilyAccountPublicKeyFail).not.toHaveBeenCalled();
  });

  it("returns the xpub", async () => {
    await expect(bitcoinFamilyAccountGetXPubLogic(context, walletAccountId)).resolves.toEqual(
      "testxpub",
    );
    expect(tracking.bitcoinFamilyAccountXpubSuccess).toHaveBeenCalledTimes(1);
    expect(tracking.bitcoinFamilyAccountXpubFail).not.toHaveBeenCalled();
  });

  it("returns the payment addresses on the zcash derivation path", async () => {
    mockedGetWalletAccount.mockReturnValueOnce(zcashWalletAccount);

    const result = await bitcoinFamilyAccountGetAddressesLogic(context, walletAccountId);

    expect(result.find((r: { path?: string }) => r.path === "m/44'/133'/0'/0/0")).toEqual({
      address: "t1ZcashReceive0",
      publicKey: Buffer.from("zcashPubkey").toString("hex"),
      path: "m/44'/133'/0'/0/0",
      intention: "payment",
    });
    expect(tracking.bitcoinFamilyAccountAddressesSuccess).toHaveBeenCalledTimes(1);
    expect(tracking.bitcoinFamilyAccountAddressesFail).not.toHaveBeenCalled();
  });
});
