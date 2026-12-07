import React from "react";
import type { MemberCredentials, TrustchainResult } from "@ledgerhq/ledger-key-ring-protocol/types";
import { act, render, renderHook, withFlagOverrides } from "tests/testSetup";
import { useLedgerSyncActivation } from "./useLedgerSyncActivation";

type RunHandlers = {
  onResult: (result: TrustchainResult) => void;
  onJobStateChanged: (jobState: { type: string }) => void;
};

const credentials = { pubkey: "pubkey", privatekey: "privatekey" } as MemberCredentials;
const trustchainResult = {
  type: "created",
  trustchain: { rootId: "rootId", applicationPath: "path", walletSyncEncryptionKey: "key" },
} as unknown as TrustchainResult;

let handlers: RunHandlers | null = null;
let userCancel: (() => void) | null = null;
let runMountCount = 0;
let mockConnectionParams: unknown;
let mockCredentials: MemberCredentials | null = credentials;
let mockVisualPending = false;
const mockTrackActivated = jest.fn();

jest.mock("@features/platform-device-intent", () => ({
  createIntent: (_definition: unknown, _input: unknown, runHandlers: RunHandlers) => {
    handlers = runHandlers;
    return {};
  },
}));

jest.mock("@features/platform-intent-wallet-sync", () => ({
  acceptLedgerSyncResult: (action: unknown) => (dispatch: (action: unknown) => void) => {
    dispatch(action);
    return true;
  },
}));

jest.mock("LLD/features/WalletSync/deviceIntents/LedgerSyncIntentRun", () => ({
  LedgerSyncIntentRun: ({
    createRunIntent,
    onUserCancel,
    deviceConnectionParams,
  }: {
    createRunIntent: () => unknown;
    onUserCancel: () => void;
    deviceConnectionParams?: unknown;
  }) => {
    React.useState(createRunIntent);
    mockConnectionParams = deviceConnectionParams;
    runMountCount += 1;
    userCancel = onUserCancel;
    return <div data-testid="ledger-sync-run" />;
  },
}));

jest.mock("LLD/features/WalletSync/deviceIntents/addMemberIntent/intentLWDDefinition", () => ({
  addMemberIntentLWDDefinition: {},
}));
jest.mock("LLD/features/WalletSync/deviceIntents/ledgerSyncResultOrder", () => ({
  ledgerSyncResultOrder: {},
}));
jest.mock("LLD/features/WalletSync/deviceIntents/useCreateSessionSdk", () => ({
  useCreateSessionSdk: () => jest.fn(),
}));
jest.mock("LLD/features/WalletSync/hooks/useInitMemberCredentials", () => ({
  useInitMemberCredentials: () => ({ memberCredentials: mockCredentials }),
}));
jest.mock("LLD/features/WalletSync/hooks/useOnTrustchainJoined", () => ({
  trackLedgerSyncActivated: () => mockTrackActivated(),
}));
jest.mock("LLD/features/WalletSync/components/WalletSyncContext", () => ({
  useWalletSyncUserState: () => ({ visualPending: mockVisualPending }),
}));

const SETTLE_MS = 1000 + 1000 + 500;

function renderActivation(initialTimeout?: number, funnelSessionId?: string) {
  return renderHook(() => useLedgerSyncActivation(funnelSessionId), {
    initialState: withFlagOverrides({
      lldWalletSync: { enabled: true, params: { watchConfig: { initialTimeout } } },
    }),
  });
}

describe("useLedgerSyncActivation", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    handlers = null;
    mockConnectionParams = undefined;
    userCancel = null;
    runMountCount = 0;
    mockCredentials = credentials;
    mockVisualPending = false;
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("binds the run to the funnel session", () => {
    const { result } = renderActivation(undefined, "funnel-session");

    act(() => result.current.start());
    render(<>{result.current.activationRun}</>);

    expect(mockConnectionParams).toEqual({
      acceptedDeviceModelIds: [],
      targetSessionId: "funnel-session",
    });
  });

  it("leaves the run unbound when the funnel has no session id", () => {
    const { result } = renderActivation();

    act(() => result.current.start());
    render(<>{result.current.activationRun}</>);

    expect(mockConnectionParams).toEqual({ acceptedDeviceModelIds: [] });
  });

  it("is idle and mounts no run before start", () => {
    const { result } = renderActivation();

    expect(result.current.status).toBe("idle");
    expect(result.current.activationRun).toBeNull();
  });

  it("mounts the run on start and never reports synchronizing before the trustchain exists", () => {
    const { result } = renderActivation();

    act(() => result.current.start());
    act(() => {
      jest.advanceTimersByTime(SETTLE_MS * 2);
    });

    expect(result.current.status).toBe("running");
    expect(result.current.activationRun).not.toBeNull();
  });

  it("reports synchronizing once the trustchain exists, then success after the watch loop settled", () => {
    const { result } = renderActivation();
    act(() => result.current.start());
    render(<>{result.current.activationRun}</>);

    act(() => handlers?.onResult(trustchainResult));

    expect(result.current.status).toBe("synchronizing");
    expect(result.current.activationRun).toBeNull();
    expect(mockTrackActivated).toHaveBeenCalledTimes(1);

    act(() => {
      jest.advanceTimersByTime(SETTLE_MS);
    });

    expect(result.current.status).toBe("success");
  });

  it("falls back to the watcher's initial timeout when the flag sets it to 0", () => {
    const { result } = renderActivation(0);
    act(() => result.current.start());
    render(<>{result.current.activationRun}</>);

    act(() => handlers?.onResult(trustchainResult));
    act(() => {
      jest.advanceTimersByTime(1500);
    });

    expect(result.current.status).toBe("synchronizing");

    act(() => {
      jest.advanceTimersByTime(1000);
    });

    expect(result.current.status).toBe("success");
  });

  it("keeps success when the background sync goes pending again", () => {
    const { result, rerender } = renderActivation();
    act(() => result.current.start());
    render(<>{result.current.activationRun}</>);
    act(() => handlers?.onResult(trustchainResult));
    act(() => {
      jest.advanceTimersByTime(SETTLE_MS);
    });
    expect(result.current.status).toBe("success");

    mockVisualPending = true;
    rerender();

    expect(result.current.status).toBe("success");
  });

  it("stays synchronizing while the watch loop is visually pending", () => {
    mockVisualPending = true;
    const { result } = renderActivation();
    act(() => result.current.start());
    render(<>{result.current.activationRun}</>);

    act(() => handlers?.onResult(trustchainResult));
    act(() => {
      jest.advanceTimersByTime(SETTLE_MS);
    });

    expect(result.current.status).toBe("synchronizing");
  });

  it("tracks the activation once when the result is delivered twice", () => {
    const { result } = renderActivation();
    act(() => result.current.start());
    render(<>{result.current.activationRun}</>);

    act(() => handlers?.onResult(trustchainResult));
    act(() => handlers?.onResult(trustchainResult));

    expect(mockTrackActivated).toHaveBeenCalledTimes(1);
  });

  it("abandons when the job fails, a seed mismatch included", () => {
    const { result } = renderActivation();
    act(() => result.current.start());
    render(<>{result.current.activationRun}</>);

    act(() => handlers?.onJobStateChanged({ type: "failed" }));

    expect(result.current.status).toBe("abandoned");
    expect(result.current.activationRun).toBeNull();
  });

  it("keeps the run open when the device rejected, so the executor offers Retry", () => {
    const { result } = renderActivation();
    act(() => result.current.start());
    render(<>{result.current.activationRun}</>);

    act(() => handlers?.onJobStateChanged({ type: "device-rejected" }));

    expect(result.current.status).toBe("running");
  });

  it("abandons when the user closes the run", () => {
    const { result } = renderActivation();
    act(() => result.current.start());
    render(<>{result.current.activationRun}</>);

    act(() => userCancel?.());

    expect(result.current.status).toBe("abandoned");
    expect(mockTrackActivated).not.toHaveBeenCalled();
  });

  it("starts a new run after an abandon", () => {
    const { result } = renderActivation();
    act(() => result.current.start());
    render(<>{result.current.activationRun}</>);
    act(() => userCancel?.());

    act(() => result.current.start());

    expect(result.current.status).toBe("running");
    expect(result.current.activationRun).not.toBeNull();
  });

  it("waits for the member credentials before mounting the run", () => {
    mockCredentials = null;
    const { result } = renderActivation();

    act(() => result.current.start());

    expect(result.current.activationRun).toBeNull();
    expect(runMountCount).toBe(0);
  });
});
