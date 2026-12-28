import { Account, TokenAccount } from "@ledgerhq/types-live";
import { getCryptoCurrencyById, findCryptoCurrencyByKeyword } from "@domain/entity-currency-crypto";
import { openModal } from "~/renderer/actions/modals";
import { openReceiveFlow } from "LLD/features/Receive";
import { sendHandler, receiveHandler, delegateHandler } from "../transactionFlow.handler";
import { createMockContext } from "./test-utils";

jest.mock("@domain/entity-currency-crypto", () => ({
  ...jest.requireActual("@domain/entity-currency-crypto"),
  findCryptoCurrencyByKeyword: jest.fn(),
}));

jest.mock("@ledgerhq/live-common/currencies/index", () => ({
  ...jest.requireActual("@ledgerhq/live-common/currencies/index"),
  parseCurrencyUnit: jest.fn((unit, amount) => amount),
}));

jest.mock("@ledgerhq/ledger-wallet-framework/cryptoAssetsStore", () => ({
  getCryptoAssetsStore: () => ({
    findTokenById: jest.fn().mockResolvedValue(null),
  }),
}));

jest.mock("~/renderer/actions/modals", () => ({
  openModal: jest.fn(() => ({ type: "OPEN_MODAL" })),
}));

jest.mock("~/renderer/modals/Receive/openReceiveFromLegacyModal", () => ({
  openModalWithReceiveFlow: (...args: Parameters<typeof openModal>) =>
    jest.requireMock("~/renderer/actions/modals").openModal(...args),
}));
jest.mock("LLD/features/Receive", () => ({
  openReceiveFlow: jest.fn(data => ({ type: "OPEN_RECEIVE_FLOW", data })),
}));

jest.mock("../../utils", () => ({
  getAccountsOrSubAccountsByCurrency: jest.fn(),
}));

import { getAccountsOrSubAccountsByCurrency } from "../../utils";

const mockFindCryptoCurrencyByKeyword = jest.mocked(findCryptoCurrencyByKeyword);
const mockGetAccountsOrSubAccountsByCurrency = jest.mocked(getAccountsOrSubAccountsByCurrency);
const mockOpenModal = jest.mocked(openModal);

const createMockAccount = (currencyId: string): Account => {
  const currency = getCryptoCurrencyById(currencyId);
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
  return {
    id: `${currencyId}-account-1`,
    type: "Account" as const,
    name: `${currency.name} 1`,
    currency,
    freshAddress: "address123",
  } as unknown as Account;
};

describe("transactionFlow.handler", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("sendHandler", () => {
    it("opens send flow without account when no currency specified", async () => {
      const context = createMockContext();

      await sendHandler({ type: "send" }, context);

      expect(context.openSendFlow).toHaveBeenCalledWith({
        recipient: undefined,
        amount: undefined,
      });
    });

    it("passes recipient and amount when provided", async () => {
      const context = createMockContext();

      await sendHandler(
        {
          type: "send",
          recipient: "0x123",
          amount: "1.5",
        },
        context,
      );

      expect(context.openSendFlow).toHaveBeenCalledWith({
        recipient: "0x123",
        amount: "1.5",
      });
    });

    it("opens asset flow when currency is not found", async () => {
      mockFindCryptoCurrencyByKeyword.mockReturnValue(undefined);
      const context = createMockContext();

      await sendHandler({ type: "send", currency: "unknown" }, context);

      expect(context.openAssetFlow).toHaveBeenCalled();
    });

    it("opens add account flow when no matching accounts", async () => {
      const mockCurrency = getCryptoCurrencyById("ethereum");
      mockFindCryptoCurrencyByKeyword.mockReturnValue(mockCurrency);
      mockGetAccountsOrSubAccountsByCurrency.mockReturnValue([]);
      const context = createMockContext();

      await sendHandler({ type: "send", currency: "ethereum" }, context);

      expect(context.openAddAccountFlow).toHaveBeenCalledWith(mockCurrency, expect.any(Function));
    });

    it("opens send flow with pre-selected account", async () => {
      const mockCurrency = getCryptoCurrencyById("ethereum");
      const mockAccount = createMockAccount("ethereum");
      mockFindCryptoCurrencyByKeyword.mockReturnValue(mockCurrency);
      mockGetAccountsOrSubAccountsByCurrency.mockReturnValue([mockAccount]);
      const context = createMockContext({ accounts: [mockAccount] });

      await sendHandler(
        {
          type: "send",
          currency: "ethereum",
          recipient: "0x456",
          amount: "2.0",
        },
        context,
      );

      expect(context.openSendFlow).toHaveBeenCalledWith({
        account: mockAccount,
        parentAccount: undefined,
        recipient: "0x456",
        amount: "2.0",
      });
    });
  });

  describe("receiveHandler", () => {
    it("opens receive modal without account when no currency specified", async () => {
      const context = createMockContext();

      await receiveHandler({ type: "receive" }, context);

      expect(context.dispatch).toHaveBeenCalledWith(
        mockOpenModal("MODAL_RECEIVE", { shouldUseReceiveOptions: false }),
      );
    });

    it("opens the receive flow on the currency, with its first account for the legacy modal", async () => {
      const mockCurrency = getCryptoCurrencyById("bitcoin");
      const mockAccount = createMockAccount("bitcoin");
      mockFindCryptoCurrencyByKeyword.mockReturnValue(mockCurrency);
      mockGetAccountsOrSubAccountsByCurrency.mockReturnValue([mockAccount]);
      const context = createMockContext({ accounts: [mockAccount] });

      await receiveHandler({ type: "receive", currency: "bitcoin" }, context);

      expect(context.dispatch).toHaveBeenCalledWith(
        jest.mocked(openReceiveFlow)({
          shouldUseReceiveOptions: false,
          sourcePage: "deeplink",
          currencyIds: ["bitcoin"],
          fallbackTarget: { accountId: mockAccount.id, assetId: mockAccount.currency.id },
        }),
      );
      expect(mockOpenModal).not.toHaveBeenCalled();
    });

    it("gives a token account's parent along with it", async () => {
      const mockCurrency = getCryptoCurrencyById("ethereum");
      const parentAccount = createMockAccount("ethereum");
      // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
      const tokenAccount = {
        type: "TokenAccount",
        id: "ethereum-token-account",
        token: { id: "ethereum/erc20/usdc", type: "TokenCurrency" },
        parentId: parentAccount.id,
      } as unknown as TokenAccount;
      mockFindCryptoCurrencyByKeyword.mockReturnValue(mockCurrency);
      mockGetAccountsOrSubAccountsByCurrency.mockReturnValue([tokenAccount]);
      const context = createMockContext({ accounts: [parentAccount] });

      await receiveHandler({ type: "receive", currency: "ethereum" }, context);

      expect(jest.mocked(openReceiveFlow)).toHaveBeenLastCalledWith(
        expect.objectContaining({
          currencyIds: ["ethereum"],
          fallbackTarget: { accountId: parentAccount.id, assetId: tokenAccount.token.id },
        }),
      );
    });
  });

  describe("delegateHandler", () => {
    it("does nothing when the currency is unknown", async () => {
      mockFindCryptoCurrencyByKeyword.mockReturnValue(undefined);
      const context = createMockContext();

      await delegateHandler({ type: "delegate", currency: "unknown" }, context);

      expect(context.dispatch).not.toHaveBeenCalled();
    });

    it("does nothing when the family of the currency has no delegate deeplink modal", async () => {
      const mockAccount = createMockAccount("ethereum");
      mockFindCryptoCurrencyByKeyword.mockReturnValue(getCryptoCurrencyById("ethereum"));
      mockGetAccountsOrSubAccountsByCurrency.mockReturnValue([mockAccount]);
      const context = createMockContext({ accounts: [mockAccount] });

      await delegateHandler({ type: "delegate", currency: "ethereum" }, context);

      expect(context.dispatch).not.toHaveBeenCalled();
    });

    it("does nothing when no currency is provided", async () => {
      const context = createMockContext();

      await delegateHandler({ type: "delegate" }, context);

      expect(context.dispatch).not.toHaveBeenCalled();
    });

    it("opens delegate modal for tezos currency", async () => {
      const mockCurrency = getCryptoCurrencyById("tezos");
      const mockAccount = createMockAccount("tezos");
      mockFindCryptoCurrencyByKeyword.mockReturnValue(mockCurrency);
      mockGetAccountsOrSubAccountsByCurrency.mockReturnValue([mockAccount]);
      const context = createMockContext({ accounts: [mockAccount] });

      await delegateHandler({ type: "delegate", currency: "tezos" }, context);

      expect(context.dispatch).toHaveBeenCalledWith(
        mockOpenModal("MODAL_DELEGATE", {
          recipient: undefined,
          account: mockAccount,
          parentAccount: undefined,
          amount: undefined,
        }),
      );
    });
  });
});
