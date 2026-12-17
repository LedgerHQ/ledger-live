import type Transport from "@ledgerhq/hw-transport";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { signPsbtWithPaymentTransaction } from "./paymentTransactionSigner";
import { createBitcoinFrameworkSigner, readAccountXpub } from "./genericSigner";

const mockBtc = jest.fn();
const mockGetWalletXpub = jest.fn();
jest.mock("@ledgerhq/hw-app-btc", () => ({
  __esModule: true,
  default: jest.fn().mockImplementation((options: unknown) => {
    mockBtc(options);
    return { getWalletXpub: mockGetWalletXpub };
  }),
}));
jest.mock("./paymentTransactionSigner", () => ({
  signPsbtWithPaymentTransaction: jest.fn().mockResolvedValue("signed-tx-hex"),
}));
jest.mock("../../bridge/generic-coin-framework/account-module/host", () => ({
  accountModuleContext: (currencyId: string) => ({
    config: async () => ({ network: currencyId }),
  }),
}));

const transport = {} as Transport;
const resolve = jest.fn().mockResolvedValue({ address: "ltc1q", publicKey: "02ab", path: "p" });

describe("createBitcoinFrameworkSigner", () => {
  beforeEach(() => jest.clearAllMocks());

  it("derives the address for the currency and derivation mode it is given", async () => {
    const signer = createBitcoinFrameworkSigner(transport, resolve);

    await signer.getAddress("84'/2'/0'/0/0", {
      currency: "litecoin",
      derivationMode: "native_segwit",
    });

    expect(resolve).toHaveBeenCalledWith(transport, {
      currency: getCryptoCurrencyById("litecoin"),
      path: "84'/2'/0'/0/0",
      derivationMode: "native_segwit",
    });
  });

  it("refuses to reach the device without a currency", async () => {
    const signer = createBitcoinFrameworkSigner(transport, resolve);

    await expect(signer.getAddress("84'/2'/0'/0/0")).rejects.toThrow("the currency is missing");
    expect(resolve).not.toHaveBeenCalled();
  });

  it("signs the PSBT on the currency's app, with the module config and the input paths", async () => {
    const signer = createBitcoinFrameworkSigner(transport, resolve);

    const signed = await signer.signTransaction("84'/2'/0'/0/0", "cHNidP8=", {
      currency: "litecoin",
      inputPaths: ["84'/2'/0'/0/0", "84'/2'/0'/1/0"],
    });

    expect(signed).toBe("signed-tx-hex");
    expect(mockBtc).toHaveBeenCalledWith({ transport, currency: "litecoin" });
    expect(signPsbtWithPaymentTransaction).toHaveBeenCalledWith(
      expect.anything(),
      { network: "litecoin" },
      "cHNidP8=",
      { path: "84'/2'/0'/0/0", inputPaths: ["84'/2'/0'/0/0", "84'/2'/0'/1/0"] },
    );
  });

  it("signs an input with the account path when the options state none", async () => {
    const signer = createBitcoinFrameworkSigner(transport, resolve);

    await signer.signTransaction("44'/2'/0'/0/0", "cHNidP8=", { currency: "litecoin" });

    expect(signPsbtWithPaymentTransaction).toHaveBeenCalledWith(
      expect.anything(),
      expect.anything(),
      "cHNidP8=",
      { path: "44'/2'/0'/0/0" },
    );
  });
});

describe("readAccountXpub", () => {
  it("reads the xpub with the currency's extended key version", async () => {
    mockGetWalletXpub.mockResolvedValue("Ltub…");

    const xpub = await readAccountXpub(transport, {
      currency: getCryptoCurrencyById("litecoin"),
      path: "84'/2'/0'",
    });

    expect(xpub).toBe("Ltub…");
    expect(mockBtc).toHaveBeenCalledWith({ transport, currency: "litecoin" });
    expect(mockGetWalletXpub).toHaveBeenCalledWith({ path: "84'/2'/0'", xpubVersion: 0x019da462 });
  });
});
