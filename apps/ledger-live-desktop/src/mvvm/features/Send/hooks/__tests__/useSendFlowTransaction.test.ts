import { renderHook, act } from "tests/testSetup";
import { useSendFlowTransaction } from "../useSendFlowTransaction";
import * as bridgeModule from "@ledgerhq/live-common/bridge/index";
import * as useBridgeTransactionModule from "@ledgerhq/live-common/bridge/useBridgeTransaction";
import * as useAccountBridgeModule from "@ledgerhq/live-common/bridge/useAccountBridge";
import { sendFeatures } from "@ledgerhq/live-common/bridge/descriptor/send/features";
import type { Account } from "@ledgerhq/types-live";
import type { Transaction } from "@ledgerhq/live-common/generated/types";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import BigNumber from "bignumber.js";

jest.mock("@ledgerhq/live-common/bridge/useBridgeTransaction");
jest.mock("@ledgerhq/live-common/bridge/index");
jest.mock("@ledgerhq/live-common/bridge/useAccountBridge", () => ({
  useAccountBridge: jest.fn(),
  useAccountBridgeOrNull: jest.fn(),
}));
jest.mock("@ledgerhq/live-common/bridge/descriptor/send/features", () => ({
  sendFeatures: {
    getBalanceTypeConfig: jest.fn(() => null),
    getRecipientAccountPatchBuilder: jest.fn(() => () => ({})),
  },
}));

const mockedGetBalanceTypeConfig = jest.mocked(sendFeatures.getBalanceTypeConfig);
const mockedGetRecipientAccountPatchBuilder = jest.mocked(
  sendFeatures.getRecipientAccountPatchBuilder,
);

/** Stubs a currency holding balance pools and returns its self-transfer patch builder. */
function stubBalanceTypeConfig() {
  const buildSelfTransferPatch = jest.fn(({ isSelfTransfer }: { isSelfTransfer: boolean }) => ({
    selfTransfer: isSelfTransfer,
  }));

  mockedGetBalanceTypeConfig.mockReturnValue({
    getOptions: jest.fn(() => []),
    getSelectedOptionId: jest.fn(() => null),
    buildSelectionPatch: jest.fn(() => ({})),
    getSelfTransferTarget: jest.fn(() => null),
    buildSelfTransferPatch,
    getSelectableBalance: jest.fn(),
  });

  return buildSelfTransferPatch;
}

describe("useSendFlowTransaction", () => {
  const mockAccount = {
    id: "mock-account-id",
    type: "Account",
    currency: { family: "cosmos" },
  } as Account;

  const mockTransaction = {
    family: "cosmos",
    recipient: "",
    amount: new BigNumber(0),
  } as Transaction;

  const mockBridgeSetTransaction = jest.fn();
  const mockBridgeUpdateTransaction = jest.fn();
  const mockSetAccount = jest.fn();
  const mockUpdateTransaction = jest.fn((tx, updates) => ({ ...tx, ...updates }));

  const mockBridge = { updateTransaction: jest.fn() };

  beforeEach(() => {
    jest.clearAllMocks();

    mockedGetBalanceTypeConfig.mockReturnValue(null);
    mockedGetRecipientAccountPatchBuilder.mockReturnValue(() => ({}));
    mockBridge.updateTransaction = mockUpdateTransaction;

    (useAccountBridgeModule.useAccountBridgeOrNull as jest.Mock).mockReturnValue(mockBridge);

    (useBridgeTransactionModule.default as jest.Mock).mockReturnValue({
      transaction: mockTransaction,
      setTransaction: mockBridgeSetTransaction,
      updateTransaction: mockBridgeUpdateTransaction,
      status: { errors: {}, warnings: {} },
      bridgeError: null,
      bridgePending: false,
      setAccount: mockSetAccount,
    });

    const bridgeObj = { updateTransaction: mockUpdateTransaction };
    (bridgeModule.getAccountBridge as jest.Mock).mockReturnValue(
      Object.assign(Promise.resolve(bridgeObj), { status: "fulfilled", value: bridgeObj }),
    );
  });

  describe("setRecipient", () => {
    it("should update recipient address", () => {
      const { result } = renderHook(() =>
        useSendFlowTransaction({
          account: mockAccount,
          parentAccount: null,
        }),
      );

      act(() => {
        result.current.actions.setRecipient({
          address: "cosmos1abc123",
        });
      });

      expect(mockUpdateTransaction).toHaveBeenCalledWith(mockTransaction, {
        recipient: "cosmos1abc123",
      });
      expect(mockBridgeSetTransaction).toHaveBeenCalled();
    });

    it("should apply memo for cosmos", () => {
      const { result } = renderHook(() =>
        useSendFlowTransaction({
          account: mockAccount,
          parentAccount: null,
        }),
      );

      act(() => {
        result.current.actions.setRecipient({
          address: "cosmos1abc123",
          memo: { value: "test memo" },
        });
      });

      expect(mockUpdateTransaction).toHaveBeenCalledWith(mockTransaction, {
        recipient: "cosmos1abc123",
        memoType: "text",
        memoValue: "test memo",
      });
    });

    it("should apply memo for solana", () => {
      const solanaTransaction = {
        family: "solana",
        recipient: "",
        amount: new BigNumber(0),
        mode: "send",
      } as Transaction;

      (useBridgeTransactionModule.default as jest.Mock).mockReturnValue({
        transaction: solanaTransaction,
        setTransaction: mockBridgeSetTransaction,
        updateTransaction: mockBridgeUpdateTransaction,
        status: { errors: {}, warnings: {} },
        bridgeError: null,
        bridgePending: false,
        setAccount: mockSetAccount,
      });

      const { result } = renderHook(() =>
        useSendFlowTransaction({
          account: mockAccount,
          parentAccount: null,
        }),
      );

      act(() => {
        result.current.actions.setRecipient({
          address: "solana-address",
          memo: { value: "solana memo" },
        });
      });

      expect(mockUpdateTransaction).toHaveBeenCalledWith(
        solanaTransaction,
        expect.objectContaining({
          recipient: "solana-address",
          memoType: "TEXT",
          memoValue: "solana memo",
        }),
      );
    });

    it("should apply tag for xrp", () => {
      const xrpTransaction = {
        family: "xrp",
        recipient: "",
        amount: new BigNumber(0),
      } as Transaction;

      (useBridgeTransactionModule.default as jest.Mock).mockReturnValue({
        transaction: xrpTransaction,
        setTransaction: mockBridgeSetTransaction,
        updateTransaction: mockBridgeUpdateTransaction,
        status: { errors: {}, warnings: {} },
        bridgeError: null,
        bridgePending: false,
        setAccount: mockSetAccount,
      });

      const { result } = renderHook(() =>
        useSendFlowTransaction({
          account: mockAccount,
          parentAccount: null,
        }),
      );

      act(() => {
        result.current.actions.setRecipient({
          address: "xrp-address",
          destinationTag: "12345",
        });
      });

      expect(mockUpdateTransaction).toHaveBeenCalledWith(xrpTransaction, {
        recipient: "xrp-address",
        tag: 12345,
      });
    });

    it("should apply memo for casper", () => {
      const casperTransaction = {
        family: "casper",
        recipient: "",
        amount: new BigNumber(0),
        fees: new BigNumber(0),
      } as Transaction;

      (useBridgeTransactionModule.default as jest.Mock).mockReturnValue({
        transaction: casperTransaction,
        setTransaction: mockBridgeSetTransaction,
        updateTransaction: mockBridgeUpdateTransaction,
        status: { errors: {}, warnings: {} },
        bridgeError: null,
        bridgePending: false,
        setAccount: mockSetAccount,
      });

      const { result } = renderHook(() =>
        useSendFlowTransaction({
          account: mockAccount,
          parentAccount: null,
        }),
      );

      act(() => {
        result.current.actions.setRecipient({
          address: "casper-address",
          memo: { value: "transfer-id-123" },
        });
      });

      expect(mockUpdateTransaction).toHaveBeenCalledWith(casperTransaction, {
        recipient: "casper-address",
        transferId: "transfer-id-123",
        memoType: "transferId",
        memoValue: "transfer-id-123",
      });
    });

    it("should handle both memo and destinationTag for xrp", () => {
      const xrpTransaction = {
        family: "xrp",
        recipient: "",
        amount: new BigNumber(0),
      } as Transaction;

      (useBridgeTransactionModule.default as jest.Mock).mockReturnValue({
        transaction: xrpTransaction,
        setTransaction: mockBridgeSetTransaction,
        updateTransaction: mockBridgeUpdateTransaction,
        status: { errors: {}, warnings: {} },
        bridgeError: null,
        bridgePending: false,
        setAccount: mockSetAccount,
      });

      const { result } = renderHook(() =>
        useSendFlowTransaction({
          account: mockAccount,
          parentAccount: null,
        }),
      );

      act(() => {
        result.current.actions.setRecipient({
          address: "xrp-address",
          memo: { value: "test" },
          destinationTag: "67890",
        });
      });

      expect(mockUpdateTransaction).toHaveBeenCalledWith(xrpTransaction, {
        recipient: "xrp-address",
        tag: 67890,
      });
    });

    it("should ignore invalid destinationTag", () => {
      const { result } = renderHook(() =>
        useSendFlowTransaction({
          account: mockAccount,
          parentAccount: null,
        }),
      );

      act(() => {
        result.current.actions.setRecipient({
          address: "xrp-address",
          destinationTag: "invalid",
        });
      });

      expect(mockUpdateTransaction).toHaveBeenCalledWith(mockTransaction, {
        recipient: "xrp-address",
      });
    });

    it.each([true, false])(
      "asks the balance-pool descriptor for a self-transfer of %s and applies its patch",
      isSelfTransfer => {
        const buildSelfTransferPatch = stubBalanceTypeConfig();

        const { result } = renderHook(() =>
          useSendFlowTransaction({
            account: mockAccount,
            parentAccount: null,
          }),
        );

        act(() => {
          result.current.actions.setRecipient({ address: "u1shielded", isSelfTransfer });
        });

        expect(buildSelfTransferPatch).toHaveBeenCalledWith({
          isSelfTransfer,
          transaction: mockTransaction,
        });
        expect(mockUpdateTransaction).toHaveBeenCalledWith(mockTransaction, {
          recipient: "u1shielded",
          selfTransfer: isSelfTransfer,
        });
      },
    );

    it("treats a recipient that says nothing about a self-transfer as a plain send", () => {
      const buildSelfTransferPatch = stubBalanceTypeConfig();

      const { result } = renderHook(() =>
        useSendFlowTransaction({
          account: mockAccount,
          parentAccount: null,
        }),
      );

      act(() => {
        result.current.actions.setRecipient({ address: "t1transparent" });
      });

      expect(buildSelfTransferPatch).toHaveBeenCalledWith({
        isSelfTransfer: false,
        transaction: mockTransaction,
      });
    });

    it("merges the recipient-account patch with the self-transfer patch into one update", () => {
      const buildSelfTransferPatch = stubBalanceTypeConfig();
      const buildPatch = jest.fn(() => ({ recipientAccountIndex: 3 }));
      mockedGetRecipientAccountPatchBuilder.mockReturnValue(buildPatch);
      const siblingAccount = genAccount("send-sibling", {
        currency: getCryptoCurrencyById("ethereum"),
      });

      const { result } = renderHook(
        () => useSendFlowTransaction({ account: mockAccount, parentAccount: null }),
        { initialState: { accounts: [siblingAccount] } },
      );

      act(() => {
        result.current.actions.setRecipient({ address: "u1sibling", isSelfTransfer: false });
      });

      expect(buildSelfTransferPatch).toHaveBeenCalledTimes(1);
      expect(buildPatch).toHaveBeenCalledWith({
        account: mockAccount,
        recipient: "u1sibling",
        accounts: [siblingAccount],
        transaction: mockTransaction,
      });
      expect(mockUpdateTransaction).toHaveBeenCalledTimes(1);
      expect(mockUpdateTransaction).toHaveBeenCalledWith(mockTransaction, {
        recipient: "u1sibling",
        selfTransfer: false,
        recipientAccountIndex: 3,
      });
    });

    it("applies the clearing patch when the recipient changes afterwards", () => {
      const buildPatch = jest
        .fn()
        .mockReturnValueOnce({ recipientAccountIndex: 3 })
        .mockReturnValueOnce({ recipientAccountIndex: undefined });
      mockedGetRecipientAccountPatchBuilder.mockReturnValue(buildPatch);

      const { result } = renderHook(() =>
        useSendFlowTransaction({ account: mockAccount, parentAccount: null }),
      );

      act(() => {
        result.current.actions.setRecipient({ address: "u1sibling" });
      });
      act(() => {
        result.current.actions.setRecipient({ address: "u1other" });
      });

      expect(mockUpdateTransaction).toHaveBeenLastCalledWith(mockTransaction, {
        recipient: "u1other",
        recipientAccountIndex: undefined,
      });
    });

    it("applies the recipient-account patch when initialized with initialRecipient", () => {
      const buildPatch = jest.fn(() => ({ recipientAccountIndex: 3 }));
      mockedGetRecipientAccountPatchBuilder.mockReturnValue(buildPatch);
      const siblingAccount = genAccount("send-sibling-init", {
        currency: getCryptoCurrencyById("ethereum"),
      });
      const mockCreateTransaction = jest.fn(() => mockTransaction);
      (useAccountBridgeModule.useAccountBridgeOrNull as jest.Mock).mockReturnValue({
        createTransaction: mockCreateTransaction,
        updateTransaction: mockUpdateTransaction,
      });

      renderHook(
        () =>
          useSendFlowTransaction({
            account: mockAccount,
            parentAccount: null,
            initialRecipient: "u1sibling",
          }),
        { initialState: { accounts: [siblingAccount] } },
      );

      const initializer = (useBridgeTransactionModule.default as jest.Mock).mock.calls[0][1];
      const initialized = initializer();

      expect(buildPatch).toHaveBeenCalledWith({
        account: mockAccount,
        recipient: "u1sibling",
        accounts: [siblingAccount],
        transaction: mockTransaction,
      });
      expect(mockUpdateTransaction).toHaveBeenCalledWith(mockTransaction, {
        recipient: "u1sibling",
        recipientAccountIndex: 3,
      });
      expect(initialized.transaction).toMatchObject({
        recipient: "u1sibling",
        recipientAccountIndex: 3,
      });
    });

    it("should not update when account is null", () => {
      const { result } = renderHook(() =>
        useSendFlowTransaction({
          account: null,
          parentAccount: null,
        }),
      );

      act(() => {
        result.current.actions.setRecipient({
          address: "test-address",
        });
      });

      expect(mockUpdateTransaction).not.toHaveBeenCalled();
    });
  });

  describe("setTransaction", () => {
    it("should set transaction", () => {
      const { result } = renderHook(() =>
        useSendFlowTransaction({
          account: mockAccount,
          parentAccount: null,
        }),
      );

      const newTransaction: Transaction = {
        ...mockTransaction,
        recipient: "new-address",
      };

      act(() => {
        result.current.actions.setTransaction(newTransaction);
      });

      expect(mockBridgeSetTransaction).toHaveBeenCalledWith(newTransaction);
    });
  });

  describe("updateTransaction", () => {
    it("should update transaction with updater function", () => {
      const { result } = renderHook(() =>
        useSendFlowTransaction({
          account: mockAccount,
          parentAccount: null,
        }),
      );

      act(() => {
        result.current.actions.updateTransaction(tx => ({
          ...tx,
          recipient: "updated-address",
        }));
      });

      expect(mockBridgeUpdateTransaction).toHaveBeenCalled();
    });
  });

  describe("state", () => {
    it("should return correct state", () => {
      const { result } = renderHook(() =>
        useSendFlowTransaction({
          account: mockAccount,
          parentAccount: null,
        }),
      );

      expect(result.current.state).toEqual({
        transaction: mockTransaction,
        status: { errors: {}, warnings: {} },
        bridgeError: null,
        bridgePending: false,
      });
    });
  });
});
