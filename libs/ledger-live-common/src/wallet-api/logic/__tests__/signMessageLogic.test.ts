import { CRYPTO_CURRENCIES_REGISTRY } from "@domain/entity-currency-crypto";
import { signMessageLogic } from "../signMessage";
import * as converters from "../../converters";
import * as signMessage from "../../../hw/signMessage/index";
import { setCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import {
  createContextContainingAccountId,
  createMessageData,
  createTokenAccount,
} from "./testHelpers";

jest.mock("@ledgerhq/coin-bitcoin/getWalletAccount", () => ({
  getWalletAccount: jest.fn().mockReturnValue({
    params: { path: "84'/0'", index: 0 },
  }),
}));

jest.mock("../../converters", () => ({
  ...jest.requireActual("../../converters"),
  getAccountIdFromWalletAccountId: jest.fn(),
  accountToWalletAPIAccount: jest.fn(),
}));

jest.mock("../../../hw/signMessage/index", () => ({
  ...jest.requireActual("../../../hw/signMessage/index"),
  prepareMessageToSign: jest.fn(),
}));

setCryptoAssetsStore({
  findTokenById: async () => undefined,
  findTokenByAddressInCurrency: async () => undefined,
  getTokensSyncHash: async () => "",
});

const mockedGetAccountIdFromWalletAccountId = jest.mocked(
  converters.getAccountIdFromWalletAccountId,
);
const mockedPrepareMessageToSign = jest.mocked(signMessage.prepareMessageToSign);

describe("signMessageLogic", () => {
  const mockWalletAPISignMessageRequested = jest.fn();
  const mockWalletAPISignMessageFail = jest.fn();

  const context = createContextContainingAccountId({
    tracking: {
      signMessageRequested: mockWalletAPISignMessageRequested,
      signMessageFail: mockWalletAPISignMessageFail,
    },
    accountsParams: [{ id: "11" }, { id: "12" }],
  });

  const uiNavigation = jest.fn();

  beforeEach(() => {
    mockWalletAPISignMessageRequested.mockClear();
    mockWalletAPISignMessageFail.mockClear();
    uiNavigation.mockClear();
    mockedGetAccountIdFromWalletAccountId.mockClear();
  });

  describe("when nominal case", () => {
    const accountId = "js:2:ethereum:0x012:";
    const messageToSign = "Message to sign";
    const walletAccountId = "806ea21d-f5f0-425a-add3-39d4b78209f1";

    beforeEach(() => {
      mockedPrepareMessageToSign.mockClear();
      mockedGetAccountIdFromWalletAccountId.mockReturnValueOnce(accountId);
    });

    it("calls uiNavigation callback with a signedOperation", async () => {
      const expectedResult = "Function called";
      const formattedMessage = createMessageData();
      mockedPrepareMessageToSign.mockResolvedValueOnce(formattedMessage);
      uiNavigation.mockResolvedValueOnce(expectedResult);

      const result = await signMessageLogic(context, walletAccountId, messageToSign, uiNavigation);

      expect(uiNavigation).toHaveBeenCalledTimes(1);
      expect(uiNavigation.mock.calls[0][1]).toEqual(formattedMessage);
      expect(result).toEqual(expectedResult);
    });

    it("calls the tracking for success", async () => {
      await signMessageLogic(context, accountId, messageToSign, uiNavigation);

      expect(mockWalletAPISignMessageRequested).toHaveBeenCalledTimes(1);
      expect(mockWalletAPISignMessageFail).toHaveBeenCalledTimes(0);
    });
  });

  describe("when account cannot be found", () => {
    const nonFoundAccountId = "js:2:ethereum:0x010:";
    const messageToSign = "Message to sign";
    const walletAccountId = "806ea21d-f5f0-425a-add3-39d4b78209f1";

    beforeEach(() => {
      mockedGetAccountIdFromWalletAccountId.mockReturnValueOnce(nonFoundAccountId);
    });

    it("returns an error", async () => {
      await expect(async () => {
        await signMessageLogic(context, walletAccountId, messageToSign, uiNavigation);
      }).rejects.toThrow("account not found");

      expect(uiNavigation).toHaveBeenCalledTimes(0);
    });

    it("calls the tracking for error", async () => {
      await expect(async () => {
        await signMessageLogic(context, walletAccountId, messageToSign, uiNavigation);
      }).rejects.toThrow();

      expect(mockWalletAPISignMessageRequested).toHaveBeenCalledTimes(1);
      expect(mockWalletAPISignMessageFail).toHaveBeenCalledTimes(1);
    });
  });

  describe("when account found is not of type 'Account'", () => {
    const tokenAccountId = "15";
    const messageToSign = "Message to sign";
    context.accounts = [createTokenAccount(tokenAccountId), ...context.accounts];
    const walletAccountId = "806ea21d-f5f0-425a-add3-39d4b78209f1";

    beforeEach(() => {
      mockedGetAccountIdFromWalletAccountId.mockReturnValueOnce(tokenAccountId);
    });

    it("returns an error", async () => {
      await expect(async () => {
        await signMessageLogic(context, walletAccountId, messageToSign, uiNavigation);
      }).rejects.toThrow("account provided should be the main one");

      expect(uiNavigation).toHaveBeenCalledTimes(0);
    });

    it("calls the tracking for error", async () => {
      await expect(async () => {
        await signMessageLogic(context, walletAccountId, messageToSign, uiNavigation);
      }).rejects.toThrow();

      expect(mockWalletAPISignMessageRequested).toHaveBeenCalledTimes(1);
      expect(mockWalletAPISignMessageFail).toHaveBeenCalledTimes(1);
    });
  });

  describe("when inner call prepareMessageToSign raise an error", () => {
    const accountId = "js:2:ethereum:0x012:";
    const messageToSign = "Message to sign";
    const walletAccountId = "806ea21d-f5f0-425a-add3-39d4b78209f1";

    beforeEach(() => {
      mockedPrepareMessageToSign.mockClear();
      mockedGetAccountIdFromWalletAccountId.mockReturnValueOnce(accountId);
    });

    it("returns an error", async () => {
      mockedPrepareMessageToSign.mockImplementationOnce(() => {
        throw new Error("Some error");
      });

      await expect(async () => {
        await signMessageLogic(context, walletAccountId, messageToSign, uiNavigation);
      }).rejects.toThrow("Some error");

      expect(uiNavigation).toHaveBeenCalledTimes(0);
    });

    it("calls the tracking for error", async () => {
      mockedPrepareMessageToSign.mockImplementationOnce(() => {
        throw new Error("Some error");
      });

      await expect(async () => {
        await signMessageLogic(context, walletAccountId, messageToSign, uiNavigation);
      }).rejects.toThrow();

      expect(mockWalletAPISignMessageRequested).toHaveBeenCalledTimes(1);
      expect(mockWalletAPISignMessageFail).toHaveBeenCalledTimes(1);
    });
  });
});

describe("signMessageLogic with a path", () => {
  const bitcoinCrypto = CRYPTO_CURRENCIES_REGISTRY["bitcoin"];
  const mockWalletAPISignMessageFail = jest.fn();
  const context = createContextContainingAccountId({
    tracking: {
      signMessageRequested: jest.fn(),
      signMessageFail: mockWalletAPISignMessageFail,
    },
    accountsParams: [{ id: "11" }, { id: "13", currency: bitcoinCrypto }],
  });
  const bitcoinAccountId = "js:2:bitcoin:0x013:";
  const walletAccountId = "806ea21d-f5f0-425a-add3-39d4b78209f1";
  const messageToSign = "4d65737361676520746f207369676e";
  const uiNavigation = jest.fn();

  beforeEach(() => {
    mockWalletAPISignMessageFail.mockClear();
    mockedPrepareMessageToSign.mockClear();
    uiNavigation.mockClear();
  });

  it.each(["m/84'/0'/0'/0/5", "84'/0'/0'/1/0", "m/84'/0'/0'/0/2147483647"])(
    "passes %s to prepareMessageToSign without the m/ prefix",
    async path => {
      mockedGetAccountIdFromWalletAccountId.mockReturnValueOnce(bitcoinAccountId);
      mockedPrepareMessageToSign.mockResolvedValueOnce(createMessageData());

      await signMessageLogic(context, walletAccountId, messageToSign, uiNavigation, path);

      expect(mockedPrepareMessageToSign).toHaveBeenCalledWith(
        expect.objectContaining({ id: bitcoinAccountId }),
        messageToSign,
        path.replace(/^m\//, ""),
      );
      expect(uiNavigation).toHaveBeenCalledTimes(1);
    },
  );

  it.each([
    "m/84'/0'/1'/0/5",
    "m/44'/0'/0'/0/5",
    "m/84'/0'/0'/2/5",
    "m/84'/0'/0'/0/5/1",
    "m/84'/0'/0'/0/2147483648",
    "m/84'/0'/0'/1/4294967296",
  ])("rejects %s, which does not belong to the account", async path => {
    mockedGetAccountIdFromWalletAccountId.mockReturnValueOnce(bitcoinAccountId);

    await expect(
      signMessageLogic(context, walletAccountId, messageToSign, uiNavigation, path),
    ).rejects.toThrow("path does not belong to the account");

    expect(uiNavigation).toHaveBeenCalledTimes(0);
    expect(mockWalletAPISignMessageFail).toHaveBeenCalledTimes(1);
  });

  it.each(["m/44'/60'/0'/0/0", "44'/60'/0'/0/0"])(
    "signs as without a path when %s is the non-bitcoin account's own path",
    async path => {
      mockedGetAccountIdFromWalletAccountId.mockReturnValueOnce("js:2:ethereum:0x011:");
      mockedPrepareMessageToSign.mockResolvedValueOnce(createMessageData());

      await signMessageLogic(context, walletAccountId, messageToSign, uiNavigation, path);

      expect(mockedPrepareMessageToSign).toHaveBeenCalledWith(
        expect.objectContaining({ id: "js:2:ethereum:0x011:" }),
        messageToSign,
        undefined,
      );
      expect(uiNavigation).toHaveBeenCalledTimes(1);
    },
  );

  it.each(["m/44'/60'/0'/0/0", "44'/60'/0'/0/0"])(
    "accepts %s when the non-bitcoin account's own path is stored with m/",
    async path => {
      const ethereumAccount = context.accounts.find(a => a.id === "js:2:ethereum:0x011:");
      if (ethereumAccount?.type !== "Account") throw new Error("missing ethereum account");
      const storedPath = ethereumAccount.freshAddressPath;
      ethereumAccount.freshAddressPath = "m/44'/60'/0'/0/0";
      mockedGetAccountIdFromWalletAccountId.mockReturnValueOnce("js:2:ethereum:0x011:");
      mockedPrepareMessageToSign.mockResolvedValueOnce(createMessageData());

      try {
        await signMessageLogic(context, walletAccountId, messageToSign, uiNavigation, path);
      } finally {
        ethereumAccount.freshAddressPath = storedPath;
      }

      expect(mockedPrepareMessageToSign).toHaveBeenCalledWith(
        expect.objectContaining({ id: "js:2:ethereum:0x011:" }),
        messageToSign,
        undefined,
      );
      expect(uiNavigation).toHaveBeenCalledTimes(1);
    },
  );

  it.each(["m/44'/60'/0'/0/1", "m/84'/0'/0'/0/5"])(
    "rejects %s on a non-bitcoin account",
    async path => {
      mockedGetAccountIdFromWalletAccountId.mockReturnValueOnce("js:2:ethereum:0x011:");

      await expect(
        signMessageLogic(context, walletAccountId, messageToSign, uiNavigation, path),
      ).rejects.toThrow("path must be the account's own path for non-bitcoin accounts");

      expect(uiNavigation).toHaveBeenCalledTimes(0);
      expect(mockWalletAPISignMessageFail).toHaveBeenCalledTimes(1);
    },
  );
});
