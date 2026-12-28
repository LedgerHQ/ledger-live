/* eslint-disable @typescript-eslint/consistent-type-assertions */
import BigNumber from "bignumber.js";
import { renderHook } from "tests/testSetup";
import { INITIAL_STATE as INITIAL_STATE_SETTINGS } from "~/renderer/reducers/settings";
import { useAmountScreenViewModel } from "../useAmountScreenViewModel";
import { getAccountBridge } from "@ledgerhq/live-common/bridge/impl";
import {
  getAccountCurrency,
  getMainAccount,
} from "@ledgerhq/ledger-wallet-framework/account/helpers";
import { useTranslatedBridgeError } from "../../../Recipient/hooks/useTranslatedBridgeError";
import type { Account, AccountLike, TokenAccount } from "@ledgerhq/types-live";
import type { Transaction, TransactionStatus } from "@ledgerhq/live-common/generated/types";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { sendFeatures } from "@ledgerhq/live-common/bridge/descriptor/send/features";
import {
  TRON_USDT_FEE_ASSET,
  createMockAccount,
  createMockTronUsdtAccount,
} from "../../../Recipient/__integrations__/__fixtures__/accounts";
import { useSendFlowTrackingProperties } from "../../../../hooks/useSendFlowTrackingProperties";
import { useSponsoredSend } from "../../../../context/SponsoredSendContext";

const mockIsCurrencyAvailable = jest.fn((_currencyId: string, _mode: string) => true);

jest.mock("@ledgerhq/live-common/bridge/impl");
jest.mock("@ledgerhq/live-common/platform/providers/RampCatalogProvider/useRampCatalog", () => ({
  useRampCatalog: () => ({
    isCurrencyAvailable: mockIsCurrencyAvailable,
    getSupportedCryptoCurrencyIds: () => null,
  }),
}));
jest.mock("@ledgerhq/ledger-wallet-framework/account/helpers");
jest.mock("../../../../hooks/useSendFlowTrackingProperties");
jest.mock("@ledgerhq/live-common/bridge/descriptor/registry", () => ({
  getSendDescriptor: jest.fn(),
}));
jest.mock("@ledgerhq/live-common/bridge/descriptor/send/features", () => ({
  sendFeatures: {
    hasFeePresets: () => false,
    shouldEstimateFeePresetsWithBridge: () => false,
    getFeePresetFallbackIds: () => [],
    canEstimateFeePresetsWithZeroAmount: () => false,
    hasCustomFees: () => false,
    hasCoinControl: () => false,
    getFeePresetOptions: jest.fn(() => []),
    getBalanceTypeConfig: jest.fn(),
    rentChangesFee: jest.fn(),
  },
}));

const onSelectFeeStrategyId = jest.fn();

jest.mock("../../../../hooks/useNetworkFees", () => ({
  useNetworkFees: () => ({
    feesRowLabel: "Network Fees",
    feesRowValue: "--",
    feesRowStrategyLabel: "Medium",
    showNetworkFees: true,
    selectedFeeStrategy: null,
    feeSelector: {
      options: [
        {
          id: "medium",
          kind: "preset",
          label: "Medium",
          sublabel: null,
          selected: true,
          onSelect: () => onSelectFeeStrategyId("medium"),
        },
        {
          id: "custom",
          kind: "custom",
          label: "Custom",
          sublabel: null,
          selected: false,
          onSelect: () => onSelectFeeStrategyId("custom"),
        },
      ],
      selectedId: "medium",
      canOpen: true,
    },
  }),
}));

let mockUpdatePending = false;
jest.mock("../useAmountInput", () => ({
  useAmountInput: () => ({
    updatePending: mockUpdatePending,
    amountValue: "0",
    amountInputMaxDecimalLength: 8,
    currencyText: "BTC",
    currencyPosition: "right",
    secondaryValue: "$0",
    inputMode: "crypto",
    onAmountChange: jest.fn(),
    onToggleInputMode: jest.fn(),
    cancelPendingUpdates: jest.fn(),
    updateBothInputs: jest.fn(),
  }),
}));

type QuickActionsParams = { availableBalance: BigNumber; disabled: boolean };
const mockUseQuickActions = jest.fn((_params: QuickActionsParams) => []);
jest.mock("../useQuickActions", () => ({
  useQuickActions: (params: QuickActionsParams) => mockUseQuickActions(params),
}));

jest.mock("../../../Recipient/hooks/useTranslatedBridgeError");

jest.mock("../../../../context/SponsoredSendContext", () => ({
  useSponsoredSend: jest.fn(),
}));

jest.mock("LLD/features/FlowWizard/FlowWizardContext", () => ({
  useFlowWizard: () => ({
    navigation: {
      goToStep: jest.fn(),
      goToNextStep: jest.fn(),
      goToPreviousStep: jest.fn(),
    },
    currentStep: null,
    contextValue: null,
  }),
}));

const mockedGetAccountBridge = jest.mocked(getAccountBridge);
const mockedGetMainAccount = jest.mocked(getMainAccount);
const mockedGetAccountCurrency = jest.mocked(getAccountCurrency);
const mockedUseTranslatedBridgeError = jest.mocked(useTranslatedBridgeError);
const mockedUseSendFlowTrackingProperties = jest.mocked(useSendFlowTrackingProperties);
const mockedUseSponsoredSend = jest.mocked(useSponsoredSend);

const SPONSORED_ID = "tronify";
const COVERING_FEE_TOKEN_ACCOUNT = createMockTronUsdtAccount({
  balance: new BigNumber(1_000_000),
  spendableBalance: new BigNumber(1_000_000),
});
const SPONSORED_IDENTITY = {
  providerName: "Provider",
  waivesErrorKeys: ["gasLimit"],
  waivesWarningKeys: ["amount"],
  feeCurrencyTicker: "USDT",
  feeTokenAccount: COVERING_FEE_TOKEN_ACCOUNT,
};
const QUOTE = {
  feeAsset: TRON_USDT_FEE_ASSET,
  value: 1_000n,
  originalValue: 1_500n,
  networkFees: { rentPayment: 0n, transfer: 0n },
};
const USDT_OFFER = {
  id: SPONSORED_ID,
  feeAsset: TRON_USDT_FEE_ASSET,
  quote: QUOTE,
  quotedAt: 0,
  state: "live",
  feeTokenAccount: COVERING_FEE_TOKEN_ACCOUNT,
};
const TRX_OFFER = {
  id: "tronify-trx",
  feeAsset: { type: "native", unit: getCryptoCurrencyById("tron").units[0] },
  quote: { ...QUOTE, feeAsset: { type: "native", unit: getCryptoCurrencyById("tron").units[0] } },
  quotedAt: 0,
  state: "live",
  feeTokenAccount: null,
};
const LOADING_USDT_OFFER = { ...USDT_OFFER, state: "loading", quote: null, quotedAt: null };
/** The context approves only a committed offer whose quote is live for the transfer. */
const APPROVED_OFFER = { feeOptionId: SPONSORED_ID };
const RELOADING = {
  committedOffer: LOADING_USDT_OFFER,
  approvedOffer: null,
};

function standardPicked(overrides: Record<string, unknown> = {}) {
  return {
    ...SPONSORED_IDENTITY,
    selectedFeeOptionId: "standard",
    sponsoredSelected: false,
    waivesNativeFee: false,
    sponsorshipAllowed: true,
    sponsoredShortfall: null,
    available: true,
    committedOffer: null,
    approvedOffer: null,
    savingsFiatFormatted: null,
    nudgeSavingsFiatFormatted: null,
    ...overrides,
  } as never;
}

function sponsoredPicked(overrides: Record<string, unknown> = {}) {
  return {
    ...SPONSORED_IDENTITY,
    selectedFeeOptionId: SPONSORED_ID,
    sponsoredSelected: true,
    waivesNativeFee: true,
    sponsorshipAllowed: true,
    sponsoredShortfall: null,
    available: true,
    committedOffer: USDT_OFFER,
    approvedOffer: APPROVED_OFFER,
    savingsFiatFormatted: null,
    nudgeSavingsFiatFormatted: null,
    ...overrides,
  } as never;
}

const SPONSORED_FEE_AMOUNTS = {
  sponsored: { value: "$1.06", secondaryValue: "1.06 USDT", originalValue: "$4.44" },
  standard: { value: "$4.44", secondaryValue: "13.44 TRX" },
};

function createNamedError(name: string): Error {
  const err = new Error("");
  err.name = name;
  return err;
}

function isAccount(account: Account | TokenAccount): account is Account {
  return account.type === "Account";
}

function renderViewModel(
  account: AccountLike,
  transaction: Transaction,
  status: TransactionStatus,
  parentAccount: Account | null = null,
) {
  return renderHook(
    () =>
      useAmountScreenViewModel({
        account,
        parentAccount,
        transaction,
        status,
        bridgePending: false,
        bridgeError: null,
        uiConfig: { hasFeePresets: true } as never,
        transactionActions: { updateTransaction: jest.fn() } as never,
        onSelectCoinControl: jest.fn(),
      }),
    {
      initialState: {
        settings: INITIAL_STATE_SETTINGS,
        settingsCurrency: { counterValue: "USD" },
      },
    },
  );
}

describe("useAmountScreenViewModel", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUpdatePending = false;
    mockIsCurrencyAvailable.mockReturnValue(true);

    mockedUseSendFlowTrackingProperties.mockReturnValue({
      flow: "send",
      newSendFlow: true,
      blockchain: "bitcoin",
      currency: "BTC",
      currency_id: "bitcoin",
    });
    jest.mocked(sendFeatures.getBalanceTypeConfig).mockReturnValue(null);
    jest.mocked(sendFeatures.rentChangesFee).mockReturnValue(false);

    mockedGetAccountBridge.mockReturnValue({
      updateTransaction: (tx: Record<string, unknown>, patch: Record<string, unknown>) => ({
        ...tx,
        ...patch,
      }),
    } as never);

    mockedGetMainAccount.mockImplementation((account: Account | TokenAccount) => {
      if (!isAccount(account)) {
        throw new Error("TokenAccount is not supported by this test helper");
      }
      return account;
    });

    mockedUseTranslatedBridgeError.mockImplementation((error?: Error) =>
      error ? { title: error.name, description: "" } : null,
    );

    mockedUseSponsoredSend.mockReturnValue(
      standardPicked({
        available: false,
        sponsorshipAllowed: false,
      }),
    );
  });

  it("shows an input-blocking recipient error and disables the amount input", () => {
    mockedGetAccountCurrency.mockReturnValue(getCryptoCurrencyById("bitcoin"));

    const account = createMockAccount({
      id: "acc",
      currency: getCryptoCurrencyById("bitcoin"),
    });
    const transaction = {
      family: "bitcoin",
      recipient: "bc1qrecipient",
      amount: new BigNumber(0),
      useAllAmount: false,
    } as Transaction;
    const status = {
      errors: { recipient: createNamedError("SourceHasMultiSign") },
      warnings: {},
      estimatedFees: new BigNumber(0),
      amount: new BigNumber(0),
      totalSpent: new BigNumber(0),
    } as TransactionStatus;
    const error = status.errors.recipient;

    const { result } = renderHook(
      () =>
        useAmountScreenViewModel({
          account,
          parentAccount: null,
          transaction,
          status,
          bridgePending: false,
          bridgeError: null,
          uiConfig: { hasFeePresets: true } as never,
          transactionActions: { updateTransaction: jest.fn() } as never,
          onSelectCoinControl: jest.fn(),
        }),
      {
        initialState: {
          settings: INITIAL_STATE_SETTINGS,
          settingsCurrency: { counterValue: "USD" },
        },
      },
    );

    expect(result.current.isInputDisabled).toBe(true);
    expect(result.current.amountMessage).toEqual({
      type: "error",
      text: "SourceHasMultiSign",
      error,
    });
  });

  describe("feeSelector option onSelect", () => {
    function buildBaseParams(currency = getCryptoCurrencyById("bitcoin")) {
      mockedGetAccountCurrency.mockReturnValue(currency);
      const account = createMockAccount({ id: "acc", currency });
      const transaction = {
        family: "bitcoin",
        recipient: "bc1q",
        amount: new BigNumber(0),
        useAllAmount: false,
        feesStrategy: "custom" as const,
        customFeeRate: new BigNumber(10),
        feePerByte: new BigNumber(5),
      } as unknown as Transaction;
      const status = {
        errors: {},
        warnings: {},
        estimatedFees: new BigNumber(0),
        amount: new BigNumber(0),
        totalSpent: new BigNumber(0),
      } as TransactionStatus;
      const updateTransaction = jest.fn();
      return { account, transaction, status, updateTransaction };
    }

    it("clears custom fee overrides when switching to a preset strategy", () => {
      const { account, transaction, status, updateTransaction } = buildBaseParams();

      const { result } = renderHook(
        () =>
          useAmountScreenViewModel({
            account,
            parentAccount: null,
            transaction,
            status,
            bridgePending: false,
            bridgeError: null,
            uiConfig: { hasFeePresets: true } as never,
            transactionActions: { updateTransaction } as never,
            onSelectCoinControl: jest.fn(),
          }),
        {
          initialState: {
            settings: { ...INITIAL_STATE_SETTINGS },
            settingsCurrency: { counterValue: "USD" },
          },
        },
      );

      const mediumOption = result.current.feeSelector.options.find(o => o.id === "medium");
      mediumOption?.onSelect();

      expect(onSelectFeeStrategyId).toHaveBeenCalledTimes(1);
      expect(onSelectFeeStrategyId).toHaveBeenCalledWith("medium");
    });

    it("does not clear custom fee overrides when selecting the custom strategy", () => {
      const { account, transaction, status, updateTransaction } = buildBaseParams();
      const txWithCustomFees = {
        ...transaction,
        feesStrategy: "medium" as const,
        customFeeRate: new BigNumber(10),
        feePerByte: new BigNumber(5),
      } as unknown as Transaction;

      const { result } = renderHook(
        () =>
          useAmountScreenViewModel({
            account,
            parentAccount: null,
            transaction: txWithCustomFees,
            status,
            bridgePending: false,
            bridgeError: null,
            uiConfig: { hasFeePresets: true } as never,
            transactionActions: { updateTransaction } as never,
            onSelectCoinControl: jest.fn(),
          }),
        {
          initialState: {
            settings: { ...INITIAL_STATE_SETTINGS },
            settingsCurrency: { counterValue: "USD" },
          },
        },
      );

      const customOption = result.current.feeSelector.options.find(o => o.id === "custom");
      customOption?.onSelect();

      expect(onSelectFeeStrategyId).toHaveBeenCalledTimes(1);
      expect(onSelectFeeStrategyId).toHaveBeenCalledWith("custom");
    });
  });

  it("shows a BTC dust/minimum error when review is disabled due to dustLimit", () => {
    mockedGetAccountCurrency.mockReturnValue(getCryptoCurrencyById("bitcoin"));

    const account = createMockAccount({
      id: "acc",
      currency: getCryptoCurrencyById("bitcoin"),
      balance: new BigNumber(10),
    });
    const transaction = {
      family: "bitcoin",
      recipient: "bc1qrecipient",
      amount: new BigNumber(1),
      useAllAmount: false,
    } as Transaction;
    const status = {
      errors: { dustLimit: createNamedError("DustLimit") },
      warnings: {},
      estimatedFees: new BigNumber(0),
      amount: new BigNumber(0),
      totalSpent: new BigNumber(0),
    } as TransactionStatus;
    const error = status.errors.dustLimit;

    const { result } = renderHook(
      () =>
        useAmountScreenViewModel({
          account,
          parentAccount: null,
          transaction,
          status,
          bridgePending: false,
          bridgeError: null,
          uiConfig: { hasFeePresets: true } as never,
          transactionActions: { updateTransaction: jest.fn() } as never,
          onSelectCoinControl: jest.fn(),
        }),
      {
        initialState: {
          settings: INITIAL_STATE_SETTINGS,
          settingsCurrency: { counterValue: "USD" },
        },
      },
    );

    expect(result.current.isInputDisabled).toBe(false);
    expect(result.current.amountMessage).toEqual({
      type: "error",
      text: "DustLimit",
      error,
    });
    expect(result.current.reviewDisabled).toBe(true);
  });

  describe("quick actions base balance", () => {
    function renderWithAccountBalance(transaction: Transaction) {
      const currency = getCryptoCurrencyById("bitcoin");
      mockedGetAccountCurrency.mockReturnValue(currency);
      const account = createMockAccount({
        id: "acc",
        currency,
        balance: new BigNumber(1000),
        spendableBalance: new BigNumber(1000),
      });
      const status = {
        errors: {},
        warnings: {},
        estimatedFees: new BigNumber(0),
        amount: new BigNumber(0),
        totalSpent: new BigNumber(0),
      } as TransactionStatus;

      return renderHook(
        () =>
          useAmountScreenViewModel({
            account,
            parentAccount: null,
            transaction,
            status,
            bridgePending: false,
            bridgeError: null,
            uiConfig: { hasFeePresets: true } as never,
            transactionActions: { updateTransaction: jest.fn() } as never,
            onSelectCoinControl: jest.fn(),
          }),
        {
          initialState: {
            settings: { ...INITIAL_STATE_SETTINGS },
            settingsCurrency: { counterValue: "USD" },
          },
        },
      );
    }

    it("uses the account balance when the coin holds a single balance", () => {
      renderWithAccountBalance({ family: "bitcoin", recipient: "bc1q" } as Transaction);

      expect(mockUseQuickActions.mock.calls[0][0]).toMatchObject({
        availableBalance: new BigNumber(1000),
      });
    });

    it("uses the selected pool's selectable ceiling, not its unbounded display balance", () => {
      jest.mocked(sendFeatures.getBalanceTypeConfig).mockReturnValue({
        getOptions: () => [
          {
            id: "public",
            translationKey: "balanceType.transparent",
            balance: new BigNumber(300),
            hasPendingBalance: false,
            icon: "check",
          },
          {
            id: "private",
            translationKey: "balanceType.shielded",
            balance: new BigNumber(700),
            hasPendingBalance: false,
            icon: "lock",
          },
        ],
        getSelectedOptionId: () => "private",
        buildSelectionPatch: () => ({}),
        getSelfTransferTarget: () => null,
        buildSelfTransferPatch: () => ({}),
        getSelectableBalance: () => new BigNumber(220),
      });

      renderWithAccountBalance({
        family: "zcash",
        recipient: "u1shielded",
        sender: "private",
      } as unknown as Transaction);

      expect(mockUseQuickActions.mock.calls[0][0]).toMatchObject({
        availableBalance: new BigNumber(220),
      });
    });
  });

  describe("sponsored fee option", () => {
    function buildAffordableParams(spendableBalance: BigNumber) {
      mockedGetAccountCurrency.mockReturnValue(getCryptoCurrencyById("bitcoin"));
      const account = createMockAccount({
        id: "acc",
        currency: getCryptoCurrencyById("bitcoin"),
        spendableBalance,
      });
      const transaction = {
        family: "bitcoin",
        recipient: "bc1qrecipient",
        amount: new BigNumber(1),
        useAllAmount: false,
      } as Transaction;
      const status = {
        errors: {},
        warnings: {},
        estimatedFees: new BigNumber(0),
        amount: new BigNumber(1),
        totalSpent: new BigNumber(1),
      } as TransactionStatus;
      return { account, transaction, status };
    }

    it.each([
      [
        "feeToken",
        "You don't have enough USDT to cover the amount and the Provider energy rental fee.",
      ],
      ["native", "You don't have enough TRX to pay the network fees with Provider."],
    ])("disables Review and names what the send is short of (%s)", (sponsoredShortfall, error) => {
      const { account, transaction, status } = buildAffordableParams(new BigNumber(1_000_000));
      const mainAccount = { currency: getCryptoCurrencyById("tron") };
      mockedUseSponsoredSend.mockReturnValue(sponsoredPicked({ mainAccount, sponsoredShortfall }));

      const { result } = renderViewModel(account, transaction, status);

      expect(result.current.reviewDisabled).toBe(true);
      expect(result.current.sponsoredFeeError).toBe(error);
    });

    it("keeps Get funds pressable when the amount itself exceeds the balance", () => {
      const { account, transaction } = buildAffordableParams(new BigNumber(1_000_000));
      const status = {
        errors: { amount: createNamedError("NotEnoughBalance") },
        warnings: {},
        estimatedFees: new BigNumber(0),
        amount: new BigNumber(1),
        totalSpent: new BigNumber(1),
      } as TransactionStatus;

      mockedUseSponsoredSend.mockReturnValue(
        sponsoredPicked({
          sponsoredShortfall: "feeToken",
        }),
      );

      const { result } = renderViewModel(account, transaction, status);

      expect(result.current.reviewShowIcon).toBe(false);
      expect(result.current.reviewDisabled).toBe(false);
      expect(result.current.sponsoredFeeError).not.toBeNull();
    });

    it("keeps Get funds pressable while the sponsored quote reloads", () => {
      const { account, transaction } = buildAffordableParams(new BigNumber(1_000_000));
      const status = {
        errors: { amount: createNamedError("NotEnoughBalance") },
        warnings: {},
        estimatedFees: new BigNumber(0),
        amount: new BigNumber(1),
        totalSpent: new BigNumber(1),
      } as TransactionStatus;

      mockedUseSponsoredSend.mockReturnValue(
        sponsoredPicked({
          ...RELOADING,
        }),
      );

      const { result } = renderViewModel(account, transaction, status);

      expect(result.current.reviewShowIcon).toBe(false);
      expect(result.current.reviewDisabled).toBe(false);
      expect(result.current.reviewLoading).toBe(false);
    });

    it("keeps a disabled Review without loading when Buy is unavailable for the currency", () => {
      mockIsCurrencyAvailable.mockReturnValue(false);
      const { account, transaction } = buildAffordableParams(new BigNumber(1_000_000));
      const status = {
        errors: { amount: createNamedError("NotEnoughBalance") },
        warnings: {},
        estimatedFees: new BigNumber(0),
        amount: new BigNumber(1),
        totalSpent: new BigNumber(1),
      } as TransactionStatus;

      mockedUseSponsoredSend.mockReturnValue(
        sponsoredPicked({
          ...RELOADING,
        }),
      );

      const { result } = renderViewModel(account, transaction, status);

      expect(mockIsCurrencyAvailable).toHaveBeenCalledWith(expect.any(String), "onRamp");
      expect(result.current.reviewShowIcon).toBe(true);
      expect(result.current.reviewLabel).toBe("Review");
      expect(result.current.reviewDisabled).toBe(true);
      expect(result.current.reviewLoading).toBe(false);
    });

    describe("a Tronify rent that is still arriving", () => {
      const ARRIVING_NOTICE =
        "Your energy rental is still on its way. Network fees will update once it arrives.";
      const status = {
        errors: {},
        warnings: {},
        estimatedFees: new BigNumber(0),
        amount: new BigNumber(1),
        totalSpent: new BigNumber(1),
      } as TransactionStatus;

      function buildTronParams() {
        mockedGetAccountCurrency.mockImplementation(account =>
          account?.type === "TokenAccount" ? account.token : getCryptoCurrencyById("tron"),
        );
        mockedGetMainAccount.mockImplementation(
          (account: Account | TokenAccount, parentAccount?: Account | null) => {
            if (isAccount(account)) return account;
            if (!parentAccount) throw new Error("A token account needs its parent account");
            return parentAccount;
          },
        );
        const usdtAccount = createMockTronUsdtAccount({ parentId: "tron_parent" });
        // The Tron descriptor's answer: only the TRC-20 send burns energy.
        jest
          .mocked(sendFeatures.rentChangesFee)
          .mockImplementation(currency => currency === usdtAccount.token);
        const tronAccount = createMockAccount({
          id: "tron_parent",
          currency: getCryptoCurrencyById("tron"),
          subAccounts: [usdtAccount],
        });
        const transaction = {
          family: "tron",
          recipient: "TRecipient",
          amount: new BigNumber(1),
          useAllAmount: false,
        } as Transaction;
        return { usdtAccount, tronAccount, transaction };
      }

      beforeEach(() => {
        mockedUseSponsoredSend.mockReturnValue(
          standardPicked({
            available: false,
            rentArriving: true,
          }),
        );
      });

      it("should tell the user when a rent is arriving on a USDT send", () => {
        const { usdtAccount, tronAccount, transaction } = buildTronParams();

        const { result } = renderViewModel(
          usdtAccount,
          { ...transaction, subAccountId: usdtAccount.id } as Transaction,
          status,
          tronAccount,
        );

        expect(result.current.sponsoredRentNotice).toBe(ARRIVING_NOTICE);
      });

      it("should stay silent when the send is native TRX, whose fee the rent won't change", () => {
        const { tronAccount, transaction } = buildTronParams();

        const { result } = renderViewModel(tronAccount, transaction, status);

        expect(result.current.sponsoredRentNotice).toBeNull();
      });

      it("should stay silent when no rent is arriving", () => {
        const { usdtAccount, tronAccount, transaction } = buildTronParams();
        mockedUseSponsoredSend.mockReturnValue(
          standardPicked({
            rentArriving: false,
          }),
        );

        const { result } = renderViewModel(
          usdtAccount,
          { ...transaction, subAccountId: usdtAccount.id } as Transaction,
          status,
          tronAccount,
        );

        expect(result.current.sponsoredRentNotice).toBeNull();
      });
    });

    it("shows no fee error and leaves Review on without a shortfall", () => {
      const { account, transaction, status } = buildAffordableParams(new BigNumber(1_000_000));

      mockedUseSponsoredSend.mockReturnValue(
        sponsoredPicked({
          sponsoredShortfall: null,
        }),
      );

      const { result } = renderViewModel(account, transaction, status);

      expect(result.current.sponsoredFeeError).toBeNull();
      expect(result.current.reviewDisabled).toBe(false);
    });

    function withGasLimitError(spendableBalance: BigNumber) {
      const { account, transaction } = buildAffordableParams(spendableBalance);
      const status = {
        errors: { gasLimit: createNamedError("NotEnoughGas") },
        warnings: {},
        estimatedFees: new BigNumber(0),
        amount: new BigNumber(1),
        totalSpent: new BigNumber(1),
      } as unknown as TransactionStatus;
      return { account, transaction, status };
    }

    it("still surfaces the NotEnoughGas amount message on the standard path", () => {
      const { account, transaction, status } = withGasLimitError(new BigNumber(1_000_000));

      mockedUseSponsoredSend.mockReturnValue(standardPicked());

      const { result } = renderViewModel(account, transaction, status);

      expect(result.current.amountMessage).toMatchObject({ type: "error", text: "NotEnoughGas" });
    });

    it("filters the waived NotEnoughGas from the amount message on the sponsored path", () => {
      const { account, transaction, status } = withGasLimitError(new BigNumber(1_000_000));

      mockedUseSponsoredSend.mockReturnValue(sponsoredPicked());

      const { result } = renderViewModel(account, transaction, status);

      expect(result.current.amountMessage).toBeNull();
    });

    it("keeps it filtered, and Review shut, while the committed offer's quote reloads", () => {
      const { account, transaction, status } = withGasLimitError(new BigNumber(1_000_000));
      mockedUseSponsoredSend.mockReturnValue(sponsoredPicked(RELOADING));

      const { result } = renderViewModel(account, transaction, status);

      expect(result.current.amountMessage).toBeNull();
      expect(result.current.reviewDisabled).toBe(true);
    });

    it("keeps NotEnoughGas on the sponsored path when the seam waives no error keys", () => {
      const { account, transaction, status } = withGasLimitError(new BigNumber(1_000_000));

      mockedUseSponsoredSend.mockReturnValue(
        sponsoredPicked({
          waivesErrorKeys: [],
        }),
      );

      const { result } = renderViewModel(account, transaction, status);

      expect(result.current.amountMessage).toMatchObject({ type: "error", text: "NotEnoughGas" });
    });

    // coin-tron's status for an energy shortfall: the burn it can't pay, plus the warning.
    function withEnergyShortfall(spendableBalance: BigNumber) {
      const { account, transaction } = buildAffordableParams(spendableBalance);
      const status = {
        errors: { gasLimit: createNamedError("NotEnoughGas") },
        warnings: { amount: createNamedError("TronNotEnoughEnergy") },
        estimatedFees: new BigNumber(0),
        amount: new BigNumber(1),
        totalSpent: new BigNumber(1),
      } as unknown as TransactionStatus;
      return { account, transaction, status };
    }

    it("hides the energy shortfall warning the sponsored fee covers", () => {
      const { account, transaction, status } = withEnergyShortfall(new BigNumber(1_000_000));

      mockedUseSponsoredSend.mockReturnValue(sponsoredPicked());

      const { result } = renderViewModel(account, transaction, status);

      expect(result.current.amountMessage).toBeNull();
    });

    it("keeps the energy shortfall warning when the seam waives no warning keys", () => {
      const { account, transaction, status } = withEnergyShortfall(new BigNumber(1_000_000));

      mockedUseSponsoredSend.mockReturnValue(
        sponsoredPicked({
          waivesWarningKeys: [],
        }),
      );

      const { result } = renderViewModel(account, transaction, status);

      expect(result.current.amountMessage).toMatchObject({
        type: "warning",
        text: "TronNotEnoughEnergy",
      });
    });

    it.each([
      ["while its quote loads", RELOADING],
      [
        "while its quote is expired",
        {
          committedOffer: { ...USDT_OFFER, state: "expired" },
          approvedOffer: null,
        },
      ],
    ])("keeps Review disabled and loading for the committed offer %s", (_, offerState) => {
      const { account, transaction, status } = buildAffordableParams(new BigNumber(1_000_000));

      mockedUseSponsoredSend.mockReturnValue(sponsoredPicked(offerState));

      const { result } = renderViewModel(account, transaction, status);

      expect(result.current.reviewLoading).toBe(true);
      expect(result.current.reviewDisabled).toBe(true);
    });

    it.each([
      ["blocks Review on a sponsored pick", sponsoredPicked(), true],
      ["leaves Review alone on Regular", standardPicked(), false],
    ])("%s until the typed amount is in the transaction", (_, context, disabled) => {
      const { account, transaction, status } = buildAffordableParams(new BigNumber(1_000_000));
      mockedUseSponsoredSend.mockReturnValue(context);
      mockUpdatePending = true;

      const { result } = renderViewModel(account, transaction, status);

      expect(result.current.reviewDisabled).toBe(disabled);
    });

    describe("without a price for the committed offer", () => {
      const UNAVAILABLE = {
        offers: [{ ...USDT_OFFER, state: "unavailable" }, TRX_OFFER],
        committedOffer: { ...USDT_OFFER, state: "unavailable" },
        approvedOffer: null,
        sponsoredQuoteUnavailable: true,
      };

      it("says so, with Review disabled and no longer loading", () => {
        const { account, transaction, status } = buildAffordableParams(new BigNumber(1_000_000));
        mockedUseSponsoredSend.mockReturnValue(sponsoredPicked(UNAVAILABLE));

        const { result } = renderViewModel(account, transaction, status);

        expect(result.current.sponsoredFeeError).toBe(
          "We can't get a price for this fee option right now. Choose another one to continue.",
        );
        expect(result.current.reviewLoading).toBe(false);
        expect(result.current.reviewDisabled).toBe(true);
      });

      it("says so rather than judge the funds against the old price", () => {
        const { account, transaction, status } = buildAffordableParams(new BigNumber(1_000_000));
        mockedUseSponsoredSend.mockReturnValue(
          sponsoredPicked({ ...UNAVAILABLE, sponsoredShortfall: "feeToken" }),
        );

        const { result } = renderViewModel(account, transaction, status);

        expect(result.current.sponsoredFeeError).toBe(
          "We can't get a price for this fee option right now. Choose another one to continue.",
        );
      });

      it("stays silent while the amount itself exceeds the balance", () => {
        const { account, transaction, status } = buildAffordableParams(new BigNumber(1_000_000));
        const exceeding = {
          ...status,
          errors: { amount: createNamedError("NotEnoughBalance") },
        } as TransactionStatus;
        mockedUseSponsoredSend.mockReturnValue(sponsoredPicked(UNAVAILABLE));

        const { result } = renderViewModel(account, transaction, exceeding);

        expect(result.current.sponsoredFeeError).toBeNull();
      });
    });

    it("leaves Review on for an approved TRX offer, which has no fee token account", () => {
      const { account, transaction, status } = buildAffordableParams(new BigNumber(1_000_000));

      mockedUseSponsoredSend.mockReturnValue(
        sponsoredPicked({
          selectedFeeOptionId: "tronify-trx",
          committedOffer: TRX_OFFER,
          approvedOffer: { feeOptionId: "tronify-trx" },
          feeTokenAccount: null,
          sponsoredShortfall: null,
        }),
      );

      const { result } = renderViewModel(account, transaction, status);

      expect(result.current.sponsoredFeeError).toBeNull();
      expect(result.current.reviewDisabled).toBe(false);
      expect(result.current.reviewLoading).toBe(false);
    });

    it("stops Review loading once the sponsored quote is present", () => {
      const { account, transaction, status } = buildAffordableParams(new BigNumber(1_000_000));

      mockedUseSponsoredSend.mockReturnValue(sponsoredPicked());

      const { result } = renderViewModel(account, transaction, status);

      expect(result.current.reviewLoading).toBe(false);
      expect(result.current.reviewDisabled).toBe(false);
    });

    describe("eligibility", () => {
      it("flags the row pending while the check is out, without offering Tronify", () => {
        const { account, transaction, status } = buildAffordableParams(new BigNumber(1_000_000));
        mockedUseSponsoredSend.mockReturnValue(
          standardPicked({
            selectedFeeOptionId: "medium",
            available: false,
            eligibilityPending: true,
          }),
        );

        const { result } = renderViewModel(account, transaction, status);

        expect(result.current.feesPending).toBe(true);
        expect(result.current.sponsoredNudge.available).toBe(false);
        // The fee row itself stays shut while it spins; the network's own fee options are not ours to lock.
        expect(result.current.feeSelector.canOpen).toBe(true);
      });

      it("shows no spinner once the check is answered or was never needed", () => {
        const { account, transaction, status } = buildAffordableParams(new BigNumber(1_000_000));
        mockedUseSponsoredSend.mockReturnValue(
          standardPicked({
            selectedFeeOptionId: "medium",
            available: false,
            eligibilityPending: false,
          }),
        );

        const { result } = renderViewModel(account, transaction, status);

        expect(result.current.feesPending).toBe(false);
        expect(result.current.feeSelector.canOpen).toBe(true);
      });
    });

    it("shows the sponsored option's own fee once it is selected", () => {
      const { account, transaction, status } = buildAffordableParams(new BigNumber(1_000_000));

      mockedUseSponsoredSend.mockReturnValue(
        sponsoredPicked({
          sponsoredFeeAmounts: SPONSORED_FEE_AMOUNTS,
        }),
      );

      const { result } = renderViewModel(account, transaction, status);

      expect(result.current.sponsoredFee).toMatchObject(SPONSORED_FEE_AMOUNTS.sponsored);
      expect(result.current.sponsoredNudge.selected).toBe(true);
    });

    it("marks the sponsored fee with the token it is paid in", () => {
      const { account, transaction, status } = buildAffordableParams(new BigNumber(1_000_000));

      mockedUseSponsoredSend.mockReturnValue(
        sponsoredPicked({
          sponsoredFeeAmounts: SPONSORED_FEE_AMOUNTS,
        }),
      );

      const { result } = renderViewModel(account, transaction, status);

      expect(result.current.sponsoredFee?.feeAsset).toEqual({
        ledgerId: COVERING_FEE_TOKEN_ACCOUNT.token.id,
        ticker: COVERING_FEE_TOKEN_ACCOUNT.token.ticker,
      });
    });

    it("shows no fee token icon when the account holds none of the fee token", () => {
      const { account, transaction, status } = buildAffordableParams(new BigNumber(1_000_000));

      mockedUseSponsoredSend.mockReturnValue(
        sponsoredPicked({
          feeTokenAccount: null,
          sponsoredFeeAmounts: SPONSORED_FEE_AMOUNTS,
        }),
      );

      const { result } = renderViewModel(account, transaction, status);

      expect(result.current.sponsoredFee?.feeAsset).toBeNull();
    });

    it("marks a fee paid in the native asset with the account's currency", () => {
      const { account, transaction, status } = buildAffordableParams(new BigNumber(1_000_000));

      mockedUseSponsoredSend.mockReturnValue(
        sponsoredPicked({
          selectedFeeOptionId: "tronify-trx",
          committedOffer: TRX_OFFER,
          approvedOffer: { feeOptionId: "tronify-trx" },
          feeTokenAccount: null,
          feeCurrencyTicker: "TRX",
          sponsoredFeeAmounts: SPONSORED_FEE_AMOUNTS,
        }),
      );

      const { result } = renderViewModel(account, transaction, status);

      expect(result.current.sponsoredFee?.feeAsset).toEqual({
        ledgerId: account.currency.id,
        ticker: account.currency.ticker,
      });
      expect(result.current.sponsoredFee?.description).toBe(
        "With Provider, a third-party energy provider, fees are paid in TRX.",
      );
    });

    it("describes the sponsored fee with the provider disclosure instead of the network fees tooltip", () => {
      const { account, transaction, status } = buildAffordableParams(new BigNumber(1_000_000));

      mockedUseSponsoredSend.mockReturnValue(
        sponsoredPicked({
          sponsoredFeeAmounts: SPONSORED_FEE_AMOUNTS,
        }),
      );

      const { result } = renderViewModel(account, transaction, status);

      expect(result.current.sponsoredFee?.description).toBe(
        "With Provider, a third-party energy provider, fees are paid in USDT.",
      );
    });

    it("shows a pending sponsored fee, not the standard estimate, while the quote reloads", () => {
      const { account, transaction, status } = buildAffordableParams(new BigNumber(1_000_000));

      mockedUseSponsoredSend.mockReturnValue(
        sponsoredPicked({
          ...RELOADING,
          sponsoredFeeAmounts: null,
        }),
      );

      const { result } = renderViewModel(account, transaction, status);

      expect(result.current.sponsoredFee).toMatchObject({
        value: "--",
        secondaryValue: null,
        originalValue: null,
      });
    });

    it("labels what the committed offer saves", () => {
      const { account, transaction, status } = buildAffordableParams(new BigNumber(1_000_000));
      mockedUseSponsoredSend.mockReturnValue(sponsoredPicked({ savingsFiatFormatted: "$1.20" }));

      const { result } = renderViewModel(account, transaction, status);

      expect(result.current.sponsoredNudge.label).toBe("$1.20 saved with Provider");
    });

    it("nudges with what the cheapest offer saves while the standard option is selected", () => {
      const { account, transaction, status } = buildAffordableParams(new BigNumber(1_000_000));
      mockedUseSponsoredSend.mockReturnValue(
        standardPicked({
          nudgeSavingsFiatFormatted: "$4.40",
        }),
      );

      const { result } = renderViewModel(account, transaction, status);

      expect(result.current.sponsoredNudge.label).toBe("You could save $4.40 with Provider");
    });

    it("claims no saving for a committed offer dearer than Regular while another one is cheaper", () => {
      const { account, transaction, status } = buildAffordableParams(new BigNumber(1_000_000));
      mockedUseSponsoredSend.mockReturnValue(
        sponsoredPicked({
          savingsFiatFormatted: null,
          nudgeSavingsFiatFormatted: "$4.40",
        }),
      );

      const { result } = renderViewModel(account, transaction, status);

      expect(result.current.sponsoredNudge.label).toBeNull();
    });

    it.each([
      ["nothing is saved", {}, {}],
      [
        "the amount itself is above the balance",
        { nudgeSavingsFiatFormatted: "$4.40" },
        { amount: createNamedError("NotEnoughBalance") },
      ],
    ])("shows no nudge, but keeps the fee row open, when %s", (_, sponsored, errors) => {
      const { account, transaction, status } = buildAffordableParams(new BigNumber(1_000_000));
      mockedUseSponsoredSend.mockReturnValue(standardPicked(sponsored));

      const { result } = renderViewModel(account, transaction, { ...status, errors });

      expect(result.current.sponsoredNudge).toMatchObject({ available: true, label: null });
    });

    it("without fiat savings, shows no label while the sponsored option is selected", () => {
      const { account, transaction, status } = buildAffordableParams(new BigNumber(1_000_000));
      mockedUseSponsoredSend.mockReturnValue(sponsoredPicked());

      const { result } = renderViewModel(account, transaction, status);

      expect(result.current.sponsoredNudge.label).toBeNull();
    });

    it("keeps the standard fee row while the standard option is selected", () => {
      const { account, transaction, status } = buildAffordableParams(new BigNumber(1_000_000));

      mockedUseSponsoredSend.mockReturnValue(
        standardPicked({
          sponsoredFeeAmounts: SPONSORED_FEE_AMOUNTS,
        }),
      );

      const { result } = renderViewModel(account, transaction, status);

      expect(result.current.sponsoredFee).toBeNull();
      expect(result.current.sponsoredNudge.selected).toBe(false);
    });

    describe("when the send spends the fee token", () => {
      beforeEach(() => {
        mockedGetAccountCurrency.mockReturnValue(getCryptoCurrencyById("tron"));
        mockedGetMainAccount.mockImplementation(
          (account: Account | TokenAccount, parentAccount?: Account | null) => {
            if (isAccount(account)) return account;
            if (!parentAccount) throw new Error("A token account needs its parent account");
            return parentAccount;
          },
        );
      });

      it.each([
        ["can't pay, with no TRX and the check not passed", 0, 10_000, false, true],
        ["can pay, with no TRX once Tronify allows the account", 0, 10_000, true, false],
        ["can't pay without the token either", 0, 0, true, true],
        ["can pay with TRX when Tronify doesn't apply", 1, 10_000, false, false],
      ])("sets the quick actions by whether the account %s", (_, trx, usdt, allowed, disabled) => {
        const feeToken = createMockTronUsdtAccount({
          parentId: "tron_parent",
          balance: new BigNumber(usdt),
          spendableBalance: new BigNumber(usdt),
        });
        const parentAccount = createMockAccount({
          id: "tron_parent",
          currency: getCryptoCurrencyById("tron"),
          balance: new BigNumber(trx),
          subAccounts: [feeToken],
        });
        const { transaction, status } = buildAffordableParams(new BigNumber(0));
        mockedUseSponsoredSend.mockReturnValue(standardPicked({ sponsorshipAllowed: allowed }));

        renderViewModel(feeToken, transaction, status, parentAccount);

        expect(mockUseQuickActions.mock.calls[0][0]).toMatchObject({ disabled });
      });
    });
  });
});
