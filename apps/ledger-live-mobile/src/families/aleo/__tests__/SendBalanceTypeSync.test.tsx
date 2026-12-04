import React from "react";
import { act, render, screen } from "@tests/test-renderer";
import type { Account } from "@ledgerhq/types-live";
import type {
  AleoAccount,
  AleoResources,
  AleoUnspentRecord,
  Transaction,
} from "@ledgerhq/live-common/families/aleo/types";
import { TRANSACTION_TYPE } from "@ledgerhq/live-common/families/aleo/constants";
import { BottomSheetBackgroundContext } from "@shared/ui-queued-bottom-sheet";
import { ALEO_TOKEN_ACCOUNT_1, makeAleoAccount } from "../__mocks__/account.mock";
import { makeAleoTransaction } from "../__mocks__/transaction.mock";
import { useAleoPrivateSync } from "../hooks/useAleoPrivateSync";
import aleoSendBalanceTypeSync from "../SendBalanceTypeSync";

jest.mock("../hooks/useAleoPrivateSync", () => ({
  useAleoPrivateSync: jest.fn(),
}));

const mockedUseAleoPrivateSync = jest.mocked(useAleoPrivateSync);
const mockStart = jest.fn();
const mockOnComplete = jest.fn();
const mockOnClose = jest.fn();
const mockRequestBackgroundTone = jest.fn();

const ONE_ALEO = 1_000_000;
const SYNCED_PROVABLE_API = {
  scannerStatus: { synced: true, percentage: 100 },
} as AleoResources["provableApi"];

const { isRequired, Component: SyncComponent } = aleoSendBalanceTypeSync;

const account = makeAleoAccount({});
const publicTransaction = makeAleoTransaction({ mode: TRANSACTION_TYPE.TRANSFER_PUBLIC });
const privateTransaction = makeAleoTransaction({
  mode: TRANSACTION_TYPE.TRANSFER_PRIVATE,
  properties: { amountRecordCommitments: [], feeRecordCommitment: null },
});

function makeRecord(microcredits: number): AleoUnspentRecord {
  return { microcredits: String(microcredits) } as AleoUnspentRecord;
}

function repeat(count: number, microcredits: number): number[] {
  return Array.from({ length: count }, () => microcredits);
}

function makeSyncedAccount(microcredits: number[]): AleoAccount {
  return makeAleoAccount({
    unspentPrivateRecords: microcredits.map(makeRecord),
    provableApi: SYNCED_PROVABLE_API,
  });
}

function mockSync({
  progress = 0,
  isSyncing = true,
  error = null,
}: { progress?: number; isSyncing?: boolean; error?: Error | null } = {}) {
  mockedUseAleoPrivateSync.mockReturnValue({
    progress,
    isSyncing,
    error,
    start: mockStart,
    stop: jest.fn(),
  });
}

function completeSync(syncedAccount: Account) {
  const { onAccountUpdated } = mockedUseAleoPrivateSync.mock.calls.at(-1)![0];

  act(() => onAccountUpdated?.(syncedAccount));
}

function renderSync(transaction: Transaction = privateTransaction) {
  return render(
    <BottomSheetBackgroundContext.Provider
      value={{ requestBackgroundTone: mockRequestBackgroundTone }}
    >
      <SyncComponent
        account={account}
        transaction={transaction}
        onComplete={mockOnComplete}
        onClose={mockOnClose}
      />
    </BottomSheetBackgroundContext.Provider>,
  );
}

describe("aleoSendBalanceTypeSync", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSync();
  });

  it("needs no sync when the public balance is picked", () => {
    expect(isRequired({ account, transaction: publicTransaction })).toBe(false);
  });

  it("needs a sync when the private balance is picked", () => {
    expect(isRequired({ account, transaction: privateTransaction })).toBe(true);
  });

  it("starts the private sync on mount and shows the progress", () => {
    mockSync({ progress: 42.4 });

    renderSync();

    expect(mockedUseAleoPrivateSync).toHaveBeenCalledWith({
      account,
      onAccountUpdated: expect.any(Function),
      autoStart: true,
    });
    expect(screen.getByText("Refreshing your private balance")).toBeOnTheScreen();
    expect(screen.getByText("42%")).toBeOnTheScreen();
    expect(screen.queryByText("Try again")).not.toBeOnTheScreen();
    expect(mockRequestBackgroundTone).not.toHaveBeenCalled();
    expect(mockOnComplete).not.toHaveBeenCalled();
  });

  it("offers to try again or to close the sheet when the sync fails", async () => {
    mockSync({ error: new Error("boom"), isSyncing: false });

    const { user } = renderSync();

    expect(screen.getByText("Private sync failed")).toBeOnTheScreen();
    expect(mockRequestBackgroundTone).toHaveBeenCalledTimes(1);
    expect(mockRequestBackgroundTone).toHaveBeenCalledWith("error");
    await user.press(screen.getByText("Try again"));
    expect(mockStart).toHaveBeenCalledTimes(1);
    await user.press(screen.getByText("Cancel"));
    expect(mockOnClose).toHaveBeenCalledTimes(1);
    expect(mockOnComplete).not.toHaveBeenCalled();
  });

  it("moves on once synced when one transaction can use every record", () => {
    renderSync();

    completeSync(makeSyncedAccount(repeat(14, ONE_ALEO)));

    expect(mockOnComplete).toHaveBeenCalledTimes(1);
  });

  it("does not count zero-value records against the limit", () => {
    renderSync();

    completeSync(makeSyncedAccount([...repeat(14, ONE_ALEO), 0, 0]));

    expect(mockOnComplete).toHaveBeenCalledTimes(1);
  });

  it("waits for the sync error instead of moving on with the records a scanner reset keeps", () => {
    renderSync();

    completeSync(
      makeAleoAccount({ unspentPrivateRecords: [makeRecord(ONE_ALEO)], provableApi: null }),
    );

    expect(mockOnComplete).not.toHaveBeenCalled();
  });

  it("warns how much one transaction can send when the records exceed the limit", async () => {
    const { user } = renderSync();

    completeSync(makeSyncedAccount([...repeat(14, ONE_ALEO), ONE_ALEO / 2]));

    expect(screen.getByText("You can send up to 14 ALEO")).toBeOnTheScreen();
    expect(screen.getByText(/one transaction can use a maximum of 14\./)).toBeOnTheScreen();
    expect(mockRequestBackgroundTone).toHaveBeenCalledTimes(1);
    expect(mockRequestBackgroundTone).toHaveBeenCalledWith("info");
    expect(mockOnComplete).not.toHaveBeenCalled();
    await user.press(screen.getByText("Continue"));
    expect(mockOnComplete).toHaveBeenCalledTimes(1);
  });

  it("checks the token records of the synced account against the token limit", () => {
    const tokenAccount = {
      ...ALEO_TOKEN_ACCOUNT_1,
      unspentPrivateRecords: repeat(14, ONE_ALEO).map(makeRecord),
    };
    const tokenTransaction = makeAleoTransaction({
      mode: TRANSACTION_TYPE.TRANSFER_TOKEN_PRIVATE,
      subAccountId: tokenAccount.id,
      properties: { amountRecordCommitments: [], feeRecordCommitment: null },
    });

    renderSync(tokenTransaction);
    completeSync({ ...makeSyncedAccount([]), subAccounts: [tokenAccount] });

    expect(screen.getByText("You can send up to 13 USAD")).toBeOnTheScreen();
    expect(screen.getByText(/one transaction can use a maximum of 13\./)).toBeOnTheScreen();
    expect(mockOnComplete).not.toHaveBeenCalled();
  });
});
