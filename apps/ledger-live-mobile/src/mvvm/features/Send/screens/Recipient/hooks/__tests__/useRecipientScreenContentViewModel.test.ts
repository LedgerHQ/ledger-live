import { track } from "@shared/analytics";
import { act, renderHook } from "@testing-library/react-native";
import { useMemoViewModel } from "../../../../components/Memo/hooks/useMemoViewModel";
import { useSendFlowTracking } from "../../../../context/SendFlowTrackingContext";
import { useSendFlowData } from "../../../../context/SendFlowContext";
import { useAddressMatchedSectionViewModel } from "../useAddressMatchedSectionViewModel";
import { useRecipientScreenView } from "../useRecipientScreenView";
import { createMockAccount } from "./accounts";
import { useRecipientScreenContentViewModel } from "../useRecipientScreenContentViewModel";
import { useSettleRecipientInputFocus } from "../useSettleRecipientInputFocus";
import { sendFeatures } from "@ledgerhq/live-common/bridge/descriptor/send/features";
import { useSendFlowMessageTracking } from "../../../../hooks/useSendFlowMessageTracking";

jest.mock("../../../../context/SendFlowTrackingContext");
jest.mock("../../../../context/SendFlowContext");
jest.mock("../../../../hooks/useSendFlowMessageTracking");
jest.mock("../../../../components/Memo/hooks/useMemoViewModel");
jest.mock("../useRecipientScreenView");
jest.mock("../useAddressMatchedSectionViewModel");
jest.mock("../useSettleRecipientInputFocus");
jest.mock("../../../../hooks/useSendFlowTrackingProperties", () => ({
  useSendFlowTrackingProperties: jest.fn(() => ({ currency: "bitcoin" })),
}));
jest.mock("~/logic/keyboardVisible", () => ({
  shouldUseKeyboardAvoidance: jest.fn(() => true),
}));
jest.mock("@ledgerhq/live-common/bridge/descriptor/send/features", () => ({
  sendFeatures: {
    hasMemoForRecipient: jest.fn(),
  },
}));

const mockedTrack = jest.mocked(track);
const mockedUseMemoViewModel = jest.mocked(useMemoViewModel);
const mockedUseRecipientScreenView = jest.mocked(useRecipientScreenView);
const mockedUseAddressMatchedSectionViewModel = jest.mocked(useAddressMatchedSectionViewModel);
const mockedUseSendFlowTracking = jest.mocked(useSendFlowTracking);
const mockedUseSendFlowData = jest.mocked(useSendFlowData);
const mockedSendFeatures = jest.mocked(sendFeatures);
const mockedUseSettleRecipientInputFocus = jest.mocked(useSettleRecipientInputFocus);
const mockedUseSendFlowMessageTracking = jest.mocked(useSendFlowMessageTracking);
const setRecipientResolution = jest.fn();

const account = createMockAccount({ id: "account_1" });
const handleAddressSelect = jest.fn();

const recipientViewModel = {
  isLoading: false,
  showInitialState: false,
  showContactsList: false,
  showEmptyContactsState: false,
  featureIntroduction: { isOpen: false },
  showMatchedAddress: true,
  result: {
    status: "valid",
    error: null,
    resolvedAddress: "resolved-address",
    bridgeErrors: {},
    bridgeWarnings: {},
    hasBridgeValidationResult: true,
    matchedAccounts: [],
    matchedContact: undefined,
    isLedgerAccount: false,
    isFirstInteraction: false,
  },
  searchValue: "typed-address",
  showBridgeSenderError: false,
  bridgeSenderError: undefined,
  showSanctionedBanner: false,
  showBridgeRecipientError: false,
  showBridgeRecipientWarning: false,
  showAddressValidationError: false,
  bridgeRecipientError: undefined,
  bridgeRecipientWarning: undefined,
  handleAddressSelect,
  isAddressComplete: true,
  isAddressValid: true,
  addressValidationErrorType: null,
  clipboardAddress: null,
  handlePasteFromClipboard: jest.fn(),
  isContactsFeatureEnabled: true,
  hasAddressBook: false,
  addressBookFamilyName: "Bitcoin",
  recipientResolution: {
    queryType: "address",
    resultType: "unknown address",
    recipientType: "external address",
    addressAlreadyUsed: false,
  },
  handleUnsupportedNetwork: jest.fn(),
  handleDismissUnsupportedNetwork: jest.fn(),
} as never;

const memoViewModel = {
  memo: { value: "12345", type: "MEMO_TEXT" },
  hasFilledMemo: true,
  memoError: undefined,
} as never;

const addressMatchedSectionViewModel = {
  isVisible: true,
  showHeader: false,
  addressMatchedLabel: "Address matched",
  suggestion: null,
  showFirstInteractionWarning: false,
};

function mockBridgePending(bridgePending: boolean) {
  mockedUseSendFlowData.mockReturnValue({
    state: { transaction: { bridgePending } },
  } as never);
}

describe("useRecipientScreenContentViewModel", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedSendFeatures.hasMemoForRecipient.mockReturnValue(true);
    mockedUseRecipientScreenView.mockReturnValue(recipientViewModel);
    mockBridgePending(false);
    mockedUseMemoViewModel.mockReturnValue(memoViewModel);
    mockedUseAddressMatchedSectionViewModel.mockReturnValue(
      addressMatchedSectionViewModel as never,
    );
    mockedUseSendFlowTracking.mockReturnValue({
      flowSessionId: "flow-id",
      inputMethod: "manual",
      resultType: null,
      recipientType: null,
      savedContactDuringFlow: false,
      setInputMethod: jest.fn(),
      setRecipientResolution,
      resetRecipientResolution: jest.fn(),
      markContactSaved: jest.fn(),
      trackMessage: jest.fn(),
      scheduleMessage: jest.fn(),
      flushMessage: jest.fn(),
      clearPendingMessage: jest.fn(),
      endSession: jest.fn(),
    });
  });

  function renderViewModel() {
    return renderHook(() =>
      useRecipientScreenContentViewModel({
        account,
        currency: account.currency,
        onAddressSelected: jest.fn(),
        recipientSupportsDomain: true,
        onAddContact: jest.fn(),
      }),
    );
  }

  it("builds the props-only view state and tracks memo visibility from effects", () => {
    const { result } = renderViewModel();

    expect(result.current.showMemo).toBe(true);
    expect(result.current.showMatched).toBe(true);
    expect(result.current.keyboardBehavior).toBe("padding");
    expect(result.current.addressMatchedSectionViewModel).toEqual(addressMatchedSectionViewModel);
    expect(mockedTrack).toHaveBeenCalledTimes(2);
    expect(mockedTrack).toHaveBeenNthCalledWith(
      1,
      "send_modal",
      expect.objectContaining({ name: "step memo" }),
    );
    expect(mockedTrack).toHaveBeenNthCalledWith(
      2,
      "send_modal",
      expect.objectContaining({ name: "step memo", button: "skip" }),
    );
    expect(mockedUseMemoViewModel).toHaveBeenCalledWith({
      address: "resolved-address",
      hasMemo: true,
    });
    expect(mockedUseAddressMatchedSectionViewModel).toHaveBeenCalledWith(
      expect.objectContaining({
        isContactsFeatureEnabled: true,
        hasAddressBook: false,
        addressBookFamilyName: "Bitcoin",
        onAddContact: expect.any(Function),
      }),
    );
  });

  it("hides memo controls when the recipient does not support memos", () => {
    mockedSendFeatures.hasMemoForRecipient.mockReturnValue(false);

    const { result } = renderViewModel();

    expect(mockedSendFeatures.hasMemoForRecipient).toHaveBeenCalledWith(
      account.currency,
      "resolved-address",
    );
    expect(result.current.showMemo).toBe(false);
    expect(mockedUseMemoViewModel).toHaveBeenCalledWith({
      address: "",
      hasMemo: false,
    });
  });

  it("tracks and forwards matched-address selection", () => {
    renderViewModel();
    const { onSelect } = mockedUseAddressMatchedSectionViewModel.mock.calls[0][0];

    act(() => {
      onSelect("destination", "name.eth");
    });

    expect(mockedTrack).toHaveBeenCalledWith(
      "button_clicked",
      expect.objectContaining({
        button: "send",
        page: "step recipient",
        resultType: "unknown address",
        recipientType: "external address",
        flow_session_id: "flow-id",
        active_warnings: [],
        active_warnings_count: 0,
      }),
    );
    expect(setRecipientResolution).toHaveBeenCalledWith("unknown address", "external address");
    expect(handleAddressSelect).toHaveBeenCalledWith("destination", "name.eth");
  });

  it("records my account and forwards the address on self transfer selection", () => {
    mockedUseRecipientScreenView.mockReturnValue(
      Object.assign({}, recipientViewModel, {
        selfTransferTarget: {
          address: "aleo1self",
          translationKey: "recipient.selfTransfer.toPrivate",
          isDestinationPublic: false,
        },
      }),
    );
    const { result } = renderViewModel();

    act(() => {
      result.current.selfTransferSectionViewModel?.onPress();
    });

    expect(setRecipientResolution).toHaveBeenCalledTimes(1);
    expect(setRecipientResolution).toHaveBeenCalledWith("my account", "my account");
    expect(handleAddressSelect).toHaveBeenCalledTimes(1);
    expect(handleAddressSelect).toHaveBeenCalledWith("aleo1self");
  });

  it.each([
    ["a contacts list", { showInitialState: true, showContactsList: true }],
    ["a clipboard suggestion", { showInitialState: true, clipboardAddress: "clipboard-address" }],
    [
      "the contacts introduction",
      { showInitialState: true, featureIntroduction: { isOpen: true } },
    ],
    ["search results", { showInitialState: false }],
  ])("reports %s as content the user has to deal with first", (_, overrides) => {
    mockedUseRecipientScreenView.mockReturnValue({
      ...(recipientViewModel as object),
      ...overrides,
    } as never);

    renderViewModel();

    expect(mockedUseSettleRecipientInputFocus).toHaveBeenLastCalledWith(true);
  });

  it("reports an empty initial step as free for the address input to focus", () => {
    mockedUseRecipientScreenView.mockReturnValue({
      ...(recipientViewModel as object),
      showInitialState: true,
    } as never);

    renderViewModel();

    expect(mockedUseSettleRecipientInputFocus).toHaveBeenLastCalledWith(false);
  });

  it("tracks add contact before opening the drawer", () => {
    const onAddContact = jest.fn();
    renderHook(() =>
      useRecipientScreenContentViewModel({
        account,
        currency: account.currency,
        onAddressSelected: jest.fn(),
        recipientSupportsDomain: true,
        onAddContact,
      }),
    );
    const { onAddContact: handleAddContact } =
      mockedUseAddressMatchedSectionViewModel.mock.calls[0][0];

    expect(handleAddContact).toEqual(expect.any(Function));
    act(() => {
      handleAddContact?.();
    });

    expect(mockedTrack).toHaveBeenCalledWith(
      "button_clicked",
      expect.objectContaining({
        button: "add contact",
        page: "step recipient",
        addressAlreadyUsed: false,
      }),
    );
    expect(onAddContact).toHaveBeenCalledTimes(1);
  });

  it("blocks the matched address and does not advance while the memo is being validated", () => {
    mockBridgePending(true);

    renderViewModel();
    const { onSelect, isBlocked } = mockedUseAddressMatchedSectionViewModel.mock.calls[0][0];

    act(() => {
      onSelect("destination");
    });

    expect(isBlocked).toBe(true);
    expect(handleAddressSelect).not.toHaveBeenCalled();
  });

  it("hides the matched address and does not advance when the memo is invalid", () => {
    mockedUseMemoViewModel.mockReturnValue({
      ...(memoViewModel as object),
      memoError: new Error("invalid memo"),
    } as never);

    const { result } = renderViewModel();
    const { onSelect } = mockedUseAddressMatchedSectionViewModel.mock.calls[0][0];

    act(() => {
      onSelect("destination");
    });

    expect(result.current.showMatched).toBe(false);
    expect(handleAddressSelect).not.toHaveBeenCalled();
  });

  it("does not block an empty memo, which goes through the skip-memo confirmation", () => {
    mockBridgePending(true);
    mockedUseMemoViewModel.mockReturnValue({
      memo: { value: "", type: "MEMO_TEXT" },
      hasFilledMemo: false,
      memoError: undefined,
    } as never);

    renderViewModel();

    expect(mockedUseAddressMatchedSectionViewModel.mock.calls[0][0].isBlocked).toBe(false);
  });

  it("shows the matched address even when the memo is empty", () => {
    mockedUseMemoViewModel.mockReturnValue({
      memo: { value: "", type: "MEMO_TEXT" },
      hasFilledMemo: false,
      memoError: undefined,
    } as never);

    const { result } = renderViewModel();

    expect(result.current.showMatched).toBe(true);
  });

  it("keeps the matched address shown and blocked while a typed memo replaces an invalid one", () => {
    mockBridgePending(true);
    mockedUseMemoViewModel.mockReturnValue({
      ...(memoViewModel as object),
      memoError: new Error("invalid memo"),
    } as never);

    const { result } = renderViewModel();

    expect(result.current.showMatched).toBe(true);
    expect(mockedUseAddressMatchedSectionViewModel.mock.calls[0][0].isBlocked).toBe(true);
  });

  it("hides the matched address when the recipient requires the empty memo", () => {
    mockedUseMemoViewModel.mockReturnValue({
      memo: { value: "", type: "MEMO_TEXT" },
      hasFilledMemo: false,
      memoError: new Error("memo required"),
    } as never);

    const { result } = renderViewModel();

    expect(result.current.showMatched).toBe(false);
  });

  it("lets a cleared memo advance while the previous memo error is still set", () => {
    mockBridgePending(true);
    mockedUseMemoViewModel.mockReturnValue({
      memo: { value: "", type: "MEMO_TEXT" },
      hasFilledMemo: false,
      memoError: new Error("invalid memo"),
    } as never);

    const { result } = renderViewModel();
    const { onSelect } = mockedUseAddressMatchedSectionViewModel.mock.calls[0][0];

    act(() => {
      onSelect("destination");
    });

    expect(result.current.showMatched).toBe(true);
    expect(handleAddressSelect).toHaveBeenCalled();
  });

  it("does not request message tracking when nothing is displayed", () => {
    renderViewModel();

    expect(mockedUseSendFlowMessageTracking).toHaveBeenLastCalledWith(
      expect.objectContaining({ step: "RECIPIENT", request: null, immediate: false }),
    );
  });

  it("tracks the sanctioned banner immediately with sanitised metadata only", () => {
    mockedUseRecipientScreenView.mockReturnValue({
      ...(recipientViewModel as object),
      showSanctionedBanner: true,
      showBridgeRecipientWarning: true,
      bridgeRecipientWarning: Object.assign(new Error(), { name: "RecipientWarning" }),
    } as never);

    renderViewModel();

    expect(mockedUseSendFlowMessageTracking).toHaveBeenLastCalledWith(
      expect.objectContaining({
        step: "RECIPIENT",
        immediate: true,
        request: expect.objectContaining({
          message: {
            messageId: "sanctioned",
            messageType: "error",
            suppressedErrors: ["RecipientWarning"],
          },
          metadata: {
            recipientType: "external address",
            recipientLength: "typed-address".length,
            memoLength: 5,
            memoType: "MEMO_TEXT",
          },
        }),
      }),
    );
  });
});
