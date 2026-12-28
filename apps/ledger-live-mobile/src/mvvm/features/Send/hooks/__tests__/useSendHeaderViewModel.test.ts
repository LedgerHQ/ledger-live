import { track } from "@shared/analytics";
import { useNavigation } from "@react-navigation/native";
import { SEND_FLOW_STEP } from "@ledgerhq/live-common/flows/send/types";
import type { Account } from "@ledgerhq/types-live";
import BigNumber from "bignumber.js";
import { sendFeatures } from "@ledgerhq/live-common/bridge/descriptor/send/features";
import { act, renderHook, withFlagOverrides } from "@tests/test-renderer";
import { ScreenName } from "~/const";
import { useMaybeAccountName } from "~/reducers/wallet";

import { useSendFlowActions, useSendFlowData } from "../../context/SendFlowContext";
import { useSendMemoReset } from "../../context/SendMemoResetContext";
import { useSendAmountDisplayMode } from "@ledgerhq/live-common/flows/send/amount/SendAmountDisplayModeContext";
import { useAvailableBalance } from "../useAvailableBalance";
import { useCurrentSendFlowStep } from "../useCurrentSendFlowStep";
import { useSendHeaderViewModel } from "../useSendHeaderViewModel";
import { setAvatar } from "@domain/entity-avatar";
import { mockAvatar } from "@domain/entity-avatar/schema.mock";
import { mockContact, mockContactAddress } from "@domain/entity-contact/schema.mock";
import { CHOSEN_AVATAR_TEST_URL, DEFAULT_AVATAR_TEST_URL } from "@features/platform-avatar/testing";
import { useRecipientContactSelection } from "../../context/RecipientContactSelectionContext";
import { useSendFlowTracking } from "../../context/SendFlowTrackingContext";

jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual<typeof import("@react-navigation/native")>("@react-navigation/native"),
  useNavigation: jest.fn(),
}));
jest.mock("~/context/Locale", () => ({
  useTranslation: () => ({
    t: (key: string, params?: { currency?: string }) =>
      key === "send.newSendFlow.title" ? `Send ${params?.currency}` : key,
  }),
}));
jest.mock("~/reducers/wallet", () => {
  const actual = jest.requireActual<typeof import("~/reducers/wallet")>("~/reducers/wallet");
  return {
    __esModule: true,
    ...actual,
    useMaybeAccountName: jest.fn(),
  };
});
jest.mock("../../context/SendFlowContext");
jest.mock("../../context/SendMemoResetContext");
jest.mock("../../context/RecipientContactSelectionContext");
jest.mock("../../context/SendFlowTrackingContext");
jest.mock("@ledgerhq/live-common/flows/send/amount/SendAmountDisplayModeContext");
jest.mock("../useAvailableBalance");
jest.mock("../useCurrentSendFlowStep");
const mockedUseNavigation = jest.mocked(useNavigation);
const mockedUseMaybeAccountName = jest.mocked(useMaybeAccountName);
const mockedUseSendFlowData = jest.mocked(useSendFlowData);
const mockedUseSendFlowActions = jest.mocked(useSendFlowActions);
const mockedUseSendMemoReset = jest.mocked(useSendMemoReset);
const mockedUseSendAmountDisplayMode = jest.mocked(useSendAmountDisplayMode);
const mockedUseAvailableBalance = jest.mocked(useAvailableBalance);
const mockedUseCurrentSendFlowStep = jest.mocked(useCurrentSendFlowStep);
const mockedUseRecipientContactSelection = jest.mocked(useRecipientContactSelection);
const mockedUseSendFlowTracking = jest.mocked(useSendFlowTracking);
const mockedTrack = jest.mocked(track);
const setInputMethod = jest.fn();

const mockAccount = {
  type: "Account",
  id: "base-account-1",
  currency: {
    type: "CryptoCurrency",
    id: "ethereum",
    family: "evm",
    ticker: "ETH",
  },
  balance: new BigNumber(7_000_000),
  spendableBalance: new BigNumber(5_969_83),
} as Account;

const mockRecipientSearch = {
  value: "",
  setValue: jest.fn(),
  clear: jest.fn(),
};

describe("useSendHeaderViewModel", () => {
  const mockNavigate = jest.fn();
  const mockGoBack = jest.fn();
  const mockCanGoBack = jest.fn(() => false);
  const mockGetState = jest.fn((): { routes: { name: string }[]; index: number } => ({
    routes: [{ name: ScreenName.SendFlowAmount }],
    index: 0,
  }));
  const mockAddListener = jest.fn(() => jest.fn());
  const mockClearRecipientSearch = jest.fn();
  const mockSetRecipientSearchValue = jest.fn();
  const mockClose = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();

    mockedUseNavigation.mockReturnValue({
      canGoBack: mockCanGoBack,
      goBack: mockGoBack,
      getState: mockGetState,
      navigate: mockNavigate,
      addListener: mockAddListener,
    } as never);
    mockedUseMaybeAccountName.mockReturnValue("Base 1");
    mockedUseSendAmountDisplayMode.mockReturnValue({
      displayMode: "fiat",
      setDisplayMode: jest.fn(),
      isFiatModeAvailable: true,
    });
    mockedUseAvailableBalance.mockReturnValue("$5,969.83");
    mockedUseCurrentSendFlowStep.mockReturnValue([
      SEND_FLOW_STEP.RECIPIENT,
      {
        id: SEND_FLOW_STEP.RECIPIENT,
        addressInput: true,
        canGoBack: false,
        showTitle: true,
        showHeaderRight: true,
      },
    ]);
    mockedUseRecipientContactSelection.mockReturnValue({
      selectedContact: undefined,
      selectContact: jest.fn(),
      clearSelectedContact: jest.fn(),
    });
    mockRecipientSearch.value = "";
    mockedUseSendFlowTracking.mockReturnValue({
      flowSessionId: "flow-id",
      inputMethod: "manual",
      resultType: null,
      recipientType: "external address",
      savedContactDuringFlow: false,
      setInputMethod,
      setRecipientResolution: jest.fn(),
      resetRecipientResolution: jest.fn(),
      markContactSaved: jest.fn(),
      trackMessage: jest.fn(),
      scheduleMessage: jest.fn(),
      flushMessage: jest.fn(),
      clearPendingMessage: jest.fn(),
      endSession: jest.fn(),
    });
    mockedUseSendFlowData.mockReturnValue({
      uiConfig: {
        recipientSupportsDomain: true,
      },
      recipientSearch: mockRecipientSearch,
      state: {
        account: {
          account: mockAccount,
          parentAccount: null,
          currency: mockAccount.currency,
        },
        transaction: {
          transaction: null,
          status: {},
          bridgeError: null,
          bridgePending: false,
        },
        recipient: null,
        operation: {
          optimisticOperation: null,
          transactionError: null,
          signed: false,
        },
        isLoading: false,
        flowStatus: "idle",
      },
    } as never);
    mockedUseSendFlowActions.mockReturnValue({
      close: mockClose,
      transaction: {
        updateTransaction: jest.fn(),
      },
      setRecipientSearchValue: mockSetRecipientSearchValue,
      clearRecipientSearch: mockClearRecipientSearch,
    } as never);
    mockedUseSendMemoReset.mockReturnValue({
      resetViewState: jest.fn(),
      registerResetViewState: jest.fn(),
      markMemoSkipped: jest.fn(),
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("shows the account name and spendable balance below the send title", () => {
    const { result } = renderHook(() => useSendHeaderViewModel());

    expect(result.current.title).toBe("Send ETH");
    expect(result.current.descriptionText).toBe("Base 1 · $5,969.83");
    expect(mockedUseAvailableBalance).toHaveBeenCalledWith(mockAccount, "fiat", undefined);
  });

  it("GIVEN the balance type step WHEN rendered THEN only the balance selection title is shown", () => {
    mockedUseCurrentSendFlowStep.mockReturnValue([
      SEND_FLOW_STEP.BALANCE_TYPE,
      {
        id: SEND_FLOW_STEP.BALANCE_TYPE,
        canGoBack: true,
        showTitle: true,
        showHeaderRight: false,
      },
    ]);

    const { result } = renderHook(() => useSendHeaderViewModel());

    expect(result.current.title).toBe("send.newSendFlow.balanceType.title");
    expect(result.current.descriptionText).toBe("");
  });

  it("GIVEN a selected balance pool WHEN rendered THEN the account summary names the pool and shows its balance", () => {
    const poolBalance = new BigNumber(1234);
    jest.spyOn(sendFeatures, "getBalanceTypeConfig").mockReturnValue({
      getSelectedOptionId: () => "private",
      buildSelectionPatch: () => ({}),
      getSelfTransferTarget: () => null,
      buildSelfTransferPatch: () => ({}),
      getSelectableBalance: () => poolBalance,
      getOptions: () => [
        {
          id: "private",
          translationKey: "balanceType.shielded",
          balance: poolBalance,
          hasPendingBalance: false,
          icon: "lock",
        },
      ],
    });

    const flowData = mockedUseSendFlowData();
    mockedUseSendFlowData.mockReturnValue({
      ...flowData,
      state: {
        ...flowData.state,
        transaction: { ...flowData.state.transaction, transaction: { family: "aleo" } },
      },
    } as never);

    const { result } = renderHook(() => useSendHeaderViewModel());

    expect(result.current.descriptionText).toBe(
      "Base 1 (send.newSendFlow.balanceType.shielded.title) · $5,969.83",
    );
    expect(mockedUseAvailableBalance).toHaveBeenCalledWith(mockAccount, "fiat", poolBalance);
  });

  it("shows address selection for a contact and returns to the recipient list", () => {
    const clearSelectedContact = jest.fn();
    mockedUseRecipientContactSelection.mockReturnValue({
      selectedContact: mockContact({ name: "Benoit" }),
      selectContact: jest.fn(),
      clearSelectedContact,
    });

    const { result } = renderHook(() => useSendHeaderViewModel());

    expect(result.current.title).toBe("send.newSendFlow.selectAddress");
    expect(result.current.descriptionText).toBe("Benoit");
    expect(result.current.showRecipientInput).toBe(false);
    expect(result.current.showHeaderRight).toBe(false);
    expect(result.current.canGoBack).toBe(true);
    expect(mockAddListener).toHaveBeenCalledWith("beforeRemove", expect.any(Function));

    result.current.handleBackPress();

    expect(mockedTrack).toHaveBeenCalledWith(
      "button_clicked",
      expect.objectContaining({
        button: "back",
        page: "select contact address",
      }),
    );
    expect(clearSelectedContact).toHaveBeenCalledTimes(1);
    expect(mockGoBack).not.toHaveBeenCalled();
  });

  it("formats the header balance with the selected amount display mode", () => {
    mockedUseSendAmountDisplayMode.mockReturnValue({
      displayMode: "crypto",
      setDisplayMode: jest.fn(),
      isFiatModeAvailable: true,
    });
    mockedUseAvailableBalance.mockReturnValue("0.0596983 ETH");

    const { result } = renderHook(() => useSendHeaderViewModel());

    expect(result.current.descriptionText).toBe("Base 1 · 0.0596983 ETH");
    expect(mockedUseAvailableBalance).toHaveBeenCalledWith(mockAccount, "crypto", undefined);
  });

  it("forces the header balance to crypto on the coin control step, ignoring the fiat display mode", () => {
    mockedUseSendAmountDisplayMode.mockReturnValue({
      displayMode: "fiat",
      setDisplayMode: jest.fn(),
      isFiatModeAvailable: true,
    });
    mockedUseCurrentSendFlowStep.mockReturnValue([
      SEND_FLOW_STEP.COIN_CONTROL,
      {
        id: SEND_FLOW_STEP.COIN_CONTROL,
        canGoBack: true,
        showTitle: true,
        showHeaderRight: false,
      },
    ]);

    renderHook(() => useSendHeaderViewModel());

    expect(mockedUseAvailableBalance).toHaveBeenCalledWith(mockAccount, "crypto", undefined);
  });

  it("navigates to ScanRecipient and fills the search with the scanned address", () => {
    const { result } = renderHook(() => useSendHeaderViewModel());

    result.current.handleQrCodeClick();

    expect(mockedTrack).toHaveBeenCalledWith(
      "button_clicked",
      expect.objectContaining({
        button: "scan qr code",
        page: "step recipient",
      }),
    );
    expect(mockClearRecipientSearch).toHaveBeenCalled();
    expect(mockNavigate).toHaveBeenCalledWith(
      ScreenName.ScanRecipient,
      expect.objectContaining({
        accountId: mockAccount.id,
        parentId: undefined,
        transaction: undefined,
        onScannedURI: expect.any(Function),
      }),
    );

    const { onScannedURI } = mockNavigate.mock.calls[0][1] as {
      onScannedURI: (result: { address: string }) => void;
    };
    onScannedURI({ address: "0xscanned" });

    expect(setInputMethod).toHaveBeenCalledWith("qr_code");
    expect(mockSetRecipientSearchValue).toHaveBeenCalledWith("0xscanned");
  });

  it("tracks close with the current send page and recipient type", () => {
    const { result } = renderHook(() => useSendHeaderViewModel());

    result.current.handleClose();

    expect(mockedTrack).toHaveBeenCalledWith(
      "button_clicked",
      expect.objectContaining({
        button: "close",
        page: "step recipient",
        recipientType: "external address",
      }),
    );
    expect(mockClose).toHaveBeenCalledTimes(1);
  });

  it("treats a multi-character recipient change as a paste", () => {
    mockRecipientSearch.value = "";
    const { result } = renderHook(() => useSendHeaderViewModel());

    result.current.handleRecipientInputChange("0xabcdef");

    expect(setInputMethod).toHaveBeenCalledWith("paste");
    expect(mockRecipientSearch.setValue).toHaveBeenCalledWith("0xabcdef");
  });

  it("treats a single-character recipient change as manual typing", () => {
    mockRecipientSearch.value = "";
    const { result } = renderHook(() => useSendHeaderViewModel());

    result.current.handleRecipientInputChange("0");

    expect(setInputMethod).toHaveBeenCalledWith("manual");
    expect(mockRecipientSearch.setValue).toHaveBeenCalledWith("0");
  });

  it("prefills the transaction amount from a scanned EIP681 URI while staying on recipient", () => {
    const amount = new BigNumber("1000000000000000000");
    const mockUpdateTransaction = jest.fn();
    const currentTransaction = {
      family: "evm",
      amount: new BigNumber(0),
      recipient: "",
      useAllAmount: false,
    };

    mockedUseSendFlowData.mockReturnValue({
      uiConfig: {
        recipientSupportsDomain: true,
      },
      recipientSearch: mockRecipientSearch,
      state: {
        account: {
          account: mockAccount,
          parentAccount: null,
          currency: mockAccount.currency,
        },
        transaction: {
          transaction: currentTransaction,
          status: {},
          bridgeError: null,
          bridgePending: false,
        },
        recipient: null,
        operation: {
          optimisticOperation: null,
          transactionError: null,
          signed: false,
        },
        isLoading: false,
        flowStatus: "idle",
      },
    } as never);
    mockedUseSendFlowActions.mockReturnValue({
      close: jest.fn(),
      transaction: {
        updateTransaction: mockUpdateTransaction,
      },
      setRecipientSearchValue: mockSetRecipientSearchValue,
      clearRecipientSearch: mockClearRecipientSearch,
    } as never);

    const { result } = renderHook(() => useSendHeaderViewModel());

    result.current.handleQrCodeClick();

    const { onScannedURI } = mockNavigate.mock.calls[0][1] as {
      onScannedURI: (result: { address: string; amount?: BigNumber }) => void;
    };
    onScannedURI({ address: "0xscanned", amount });

    expect(mockSetRecipientSearchValue).toHaveBeenCalledWith("0xscanned");
    expect(mockUpdateTransaction).toHaveBeenCalledTimes(1);
    const updater = mockUpdateTransaction.mock.calls[0][0];
    expect(updater(currentTransaction)).toEqual(
      expect.objectContaining({
        amount,
        useAllAmount: false,
      }),
    );
    expect(mockGoBack).not.toHaveBeenCalled();
  });

  describe("recipient input placeholder", () => {
    const mockRecipientStep = ({ supportsDomain }: { supportsDomain: boolean }) => {
      mockedUseSendFlowData.mockReturnValue({
        uiConfig: { recipientSupportsDomain: supportsDomain },
        recipientSearch: mockRecipientSearch,
        state: {
          account: {
            account: mockAccount,
            parentAccount: null,
            currency: { ...mockAccount.currency, id: "ethereum" },
          },
          transaction: { transaction: null, status: {} },
          recipient: null,
        },
      } as never);
    };

    const withContactsFlag = (enabled: boolean, eligibleAddressFamilies: string[] = ["evm"]) =>
      withFlagOverrides({
        lwmContacts: {
          enabled,
          params: { newBadge: false, eligibleAddressFamilies },
        },
      });

    it("mentions contacts and ENS when the network supports both", () => {
      mockRecipientStep({ supportsDomain: true });

      const { result } = renderHook(() => useSendHeaderViewModel(), {
        overrideInitialState: withContactsFlag(true),
      });

      expect(result.current.recipientPlaceholder).toBe("send.newSendFlow.placeholderWithContacts");
    });

    it("mentions contacts only when the network has no ENS support", () => {
      mockRecipientStep({ supportsDomain: false });

      const { result } = renderHook(() => useSendHeaderViewModel(), {
        overrideInitialState: withContactsFlag(true),
      });

      expect(result.current.recipientPlaceholder).toBe(
        "send.newSendFlow.placeholderNoEnsWithContacts",
      );
    });

    it("keeps the default placeholder when the currency family is not eligible", () => {
      mockRecipientStep({ supportsDomain: true });

      const { result } = renderHook(() => useSendHeaderViewModel(), {
        overrideInitialState: withContactsFlag(true, ["bitcoin"]),
      });

      expect(result.current.recipientPlaceholder).toBe("send.newSendFlow.placeholder");
    });

    it("keeps the default placeholder when the contacts feature is disabled", () => {
      mockRecipientStep({ supportsDomain: false });

      const { result } = renderHook(() => useSendHeaderViewModel(), {
        overrideInitialState: withContactsFlag(false),
      });

      expect(result.current.recipientPlaceholder).toBe("send.newSendFlow.placeholderNoENS");
    });
  });

  describe("leaving the amount step", () => {
    const ADDRESS = "0x1234567890abcdef1234567890abcdef12345678";

    const mockAmountStep = () => {
      mockedUseCurrentSendFlowStep.mockReturnValue([
        SEND_FLOW_STEP.AMOUNT,
        {
          id: SEND_FLOW_STEP.AMOUNT,
          addressInput: true,
          canGoBack: true,
          showTitle: true,
          showHeaderRight: true,
        },
      ]);
      mockedUseSendFlowData.mockReturnValue({
        uiConfig: { recipientSupportsDomain: true },
        recipientSearch: mockRecipientSearch,
        state: {
          account: {
            account: mockAccount,
            parentAccount: null,
            currency: { ...mockAccount.currency, id: "ethereum" },
          },
          transaction: { transaction: { recipient: ADDRESS }, status: {} },
          recipient: { address: ADDRESS },
        },
      } as never);
    };

    it("opens Recipient when Amount is the first screen in the flow", () => {
      mockAmountStep();
      mockCanGoBack.mockReturnValue(false);

      const { result } = renderHook(() => useSendHeaderViewModel());

      result.current.handleRecipientInputPress();

      expect(mockSetRecipientSearchValue).toHaveBeenCalledWith(ADDRESS);
      expect(mockNavigate).toHaveBeenCalledWith(ScreenName.SendFlowRecipient);
      expect(mockGoBack).not.toHaveBeenCalled();
    });

    it("resets amount and skipped memo when going back from the amount step", () => {
      const resetViewState = jest.fn();
      const updateTransaction = jest.fn();
      mockedUseSendMemoReset.mockReturnValue({
        resetViewState,
        registerResetViewState: jest.fn(),
        markMemoSkipped: jest.fn(),
      });
      mockedUseSendFlowActions.mockReturnValue({
        close: jest.fn(),
        transaction: { updateTransaction },
        setRecipientSearchValue: mockSetRecipientSearchValue,
        clearRecipientSearch: mockClearRecipientSearch,
      } as never);
      mockAmountStep();
      mockCanGoBack.mockReturnValue(true);

      const { result } = renderHook(() => useSendHeaderViewModel());
      result.current.handleBackPress();

      expect(updateTransaction).toHaveBeenCalledTimes(1);
      const updater = updateTransaction.mock.calls[0][0];
      const next = updater({
        amount: new BigNumber(100),
        useAllAmount: true,
        feesStrategy: "fast",
      });
      expect(Number(next.amount)).toBe(0);
      expect(next.useAllAmount).toBe(false);
      expect(next.feesStrategy).toBeNull();
      expect(resetViewState).toHaveBeenCalledTimes(1);
      expect(mockSetRecipientSearchValue).toHaveBeenCalledWith(ADDRESS);
      expect(mockGoBack).toHaveBeenCalledTimes(1);
    });
  });

  describe("leaving the recipient step", () => {
    const EDITED_ADDRESS = "0x1111111111111111111111111111111111111111";
    const PREVIOUS_RECIPIENT = {
      address: "0x2222222222222222222222222222222222222222",
      memo: { value: "42", type: "MEMO_TEXT" },
    };

    const mockRecipientStep = (recipient: unknown) => {
      mockedUseCurrentSendFlowStep.mockReturnValue([
        SEND_FLOW_STEP.RECIPIENT,
        {
          id: SEND_FLOW_STEP.RECIPIENT,
          addressInput: true,
          canGoBack: true,
          showTitle: true,
          showHeaderRight: true,
        },
      ]);
      mockedUseSendFlowData.mockReturnValue({
        uiConfig: { recipientSupportsDomain: true },
        recipientSearch: mockRecipientSearch,
        state: {
          account: {
            account: mockAccount,
            parentAccount: null,
            currency: mockAccount.currency,
          },
          transaction: { transaction: null, status: {} },
          recipient,
        },
      } as never);
    };

    it("restores the recipient the step was opened with when going back", () => {
      const setRecipient = jest.fn();
      mockedUseSendFlowActions.mockReturnValue({
        close: jest.fn(),
        transaction: { updateTransaction: jest.fn(), setRecipient },
        setRecipientSearchValue: mockSetRecipientSearchValue,
        clearRecipientSearch: mockClearRecipientSearch,
      } as never);
      mockCanGoBack.mockReturnValue(true);
      mockRecipientStep(PREVIOUS_RECIPIENT);

      const { result, rerender } = renderHook(() => useSendHeaderViewModel());

      // The memo input writes the address being typed into the transaction as soon as it
      // validates, so the draft below is what the step leaves behind without this reset.
      mockRecipientStep({ address: EDITED_ADDRESS, memo: { value: "", type: "MEMO_TEXT" } });
      rerender({});
      result.current.handleBackPress();

      expect(setRecipient).toHaveBeenCalledWith(PREVIOUS_RECIPIENT);
      expect(mockGoBack).toHaveBeenCalledTimes(1);
    });

    it("leaves the recipient alone when it was not edited", () => {
      const setRecipient = jest.fn();
      mockedUseSendFlowActions.mockReturnValue({
        close: jest.fn(),
        transaction: { updateTransaction: jest.fn(), setRecipient },
        setRecipientSearchValue: mockSetRecipientSearchValue,
        clearRecipientSearch: mockClearRecipientSearch,
      } as never);
      mockCanGoBack.mockReturnValue(true);
      mockRecipientStep(PREVIOUS_RECIPIENT);

      const { result } = renderHook(() => useSendHeaderViewModel());
      result.current.handleBackPress();

      expect(setRecipient).not.toHaveBeenCalled();
      expect(mockGoBack).toHaveBeenCalledTimes(1);
    });
  });

  describe("recipient on the amount step", () => {
    const ADDRESS = "0x1234567890abcdef1234567890abcdef12345678";

    const mockAmountStep = (recipient: Record<string, unknown>) => {
      mockedUseCurrentSendFlowStep.mockReturnValue([
        SEND_FLOW_STEP.AMOUNT,
        {
          id: SEND_FLOW_STEP.AMOUNT,
          addressInput: true,
          canGoBack: true,
          showTitle: true,
          showHeaderRight: true,
        },
      ]);
      mockedUseSendFlowData.mockReturnValue({
        uiConfig: { recipientSupportsDomain: true },
        recipientSearch: mockRecipientSearch,
        state: {
          account: {
            account: mockAccount,
            parentAccount: null,
            currency: { ...mockAccount.currency, id: "ethereum" },
          },
          transaction: { transaction: { recipient: ADDRESS }, status: {} },
          recipient,
        },
      } as never);
    };

    it("shows the formatted address when the recipient has no label", () => {
      mockAmountStep({ address: ADDRESS });

      const { result } = renderHook(() => useSendHeaderViewModel());

      expect(result.current.formattedAddress).toBe("0x123456...12345678");
    });

    it("shows the label of a self-transfer recipient", () => {
      mockAmountStep({ address: ADDRESS, displayLabel: "Private balance", isSelfTransfer: true });

      const { result } = renderHook(() => useSendHeaderViewModel());

      expect(result.current.formattedAddress).toBe("Private balance");
    });

    const withContactForAddress = withFlagOverrides(
      {
        lwmContacts: {
          enabled: true,
          params: { newBadge: false, eligibleAddressFamilies: ["evm"] },
        },
      },
      state => ({
        ...state,
        contacts: {
          contacts: [
            mockContact({
              name: "Ada",
              addresses: [mockContactAddress({ currencyId: "ethereum", address: ADDRESS })],
            }),
          ],
        },
      }),
    );

    it("shows the contact name when the recipient has no label", () => {
      mockAmountStep({ address: ADDRESS });

      const { result } = renderHook(() => useSendHeaderViewModel(), {
        overrideInitialState: withContactForAddress,
      });

      expect(result.current.formattedAddress).toBe("Ada");
    });

    it("exposes the chosen avatar url when the avatar flag is on", () => {
      mockAmountStep({ address: ADDRESS });

      const { result, store } = renderHook(() => useSendHeaderViewModel(), {
        overrideInitialState: withFlagOverrides(
          { avatar: { enabled: true } },
          withContactForAddress,
        ),
      });
      act(() => {
        store.dispatch(setAvatar(mockAvatar()));
      });

      expect(result.current.meAvatarUrl).toBe(CHOSEN_AVATAR_TEST_URL);
    });

    it("exposes the default avatar url when the avatar flag is off", () => {
      mockAmountStep({ address: ADDRESS });

      const { result, store } = renderHook(() => useSendHeaderViewModel(), {
        overrideInitialState: withFlagOverrides(
          { avatar: { enabled: false } },
          withContactForAddress,
        ),
      });
      act(() => {
        store.dispatch(setAvatar(mockAvatar()));
      });

      expect(result.current.meAvatarUrl).toBe(DEFAULT_AVATAR_TEST_URL);
    });

    it("shows the self-transfer label instead of a contact saved for the same address", () => {
      mockAmountStep({ address: ADDRESS, displayLabel: "Private balance", isSelfTransfer: true });

      const { result } = renderHook(() => useSendHeaderViewModel(), {
        overrideInitialState: withContactForAddress,
      });

      expect(result.current.formattedAddress).toBe("Private balance");
    });

    it("ignores a label set for another address", () => {
      mockAmountStep({ address: "0xother", displayLabel: "Private balance" });

      const { result } = renderHook(() => useSendHeaderViewModel());

      expect(result.current.formattedAddress).toBe("0x123456...12345678");
    });
  });
});
