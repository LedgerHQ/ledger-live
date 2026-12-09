import { act, renderHook } from "@tests/test-renderer";
import type { Account } from "@ledgerhq/types-live";
import { STAKE_POSITION_SYNC_WAIT_MS } from "@features/flow-stake-position";
import { useExitReconciliation } from "./useExitReconciliation";

let mockSyncError: Error | null = null;
jest.mock("@ledgerhq/live-common/bridge/react/index", () => ({
  useAccountSyncState: () => ({ pending: false, error: mockSyncError }),
}));

const accountSyncedAt = (time: number) =>
  ({ id: "account-id", lastSyncDate: new Date(time) }) as unknown as Account;

let account = accountSyncedAt(1000);

function setup() {
  return renderHook(() => useExitReconciliation(account));
}

describe("useExitReconciliation", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockSyncError = null;
    account = accountSyncedAt(1000);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("should wait for nothing until a broadcast fails", () => {
    const { result } = setup();

    expect(result.current.isReconciling).toBe(false);
  });

  it("should wait from the failure, even if no sync is pending yet", () => {
    const { result } = setup();

    act(() => result.current.startReconciliation());

    expect(result.current.isReconciling).toBe(true);
  });

  it("should stop waiting once the account syncs again", () => {
    const { result, rerender } = setup();
    act(() => result.current.startReconciliation());

    account = accountSyncedAt(2000);
    rerender(undefined);

    expect(result.current.isReconciling).toBe(false);
  });

  it("should stop waiting when the sync fails", () => {
    const { result, rerender } = setup();
    act(() => result.current.startReconciliation());

    mockSyncError = new Error("The sync failed");
    rerender(undefined);

    expect(result.current.isReconciling).toBe(false);
  });

  it("should stop waiting for a sync that never comes after the shared wait", () => {
    const { result } = setup();
    act(() => result.current.startReconciliation());

    act(() => {
      jest.advanceTimersByTime(STAKE_POSITION_SYNC_WAIT_MS - 1);
    });
    expect(result.current.isReconciling).toBe(true);
    act(() => {
      jest.advanceTimersByTime(1);
    });

    expect(result.current.isReconciling).toBe(false);
  });

  it("should wait again for a second failed broadcast", () => {
    const { result, rerender } = setup();
    act(() => result.current.startReconciliation());
    account = accountSyncedAt(2000);
    rerender(undefined);
    expect(result.current.isReconciling).toBe(false);

    act(() => result.current.startReconciliation());

    expect(result.current.isReconciling).toBe(true);
  });
});
