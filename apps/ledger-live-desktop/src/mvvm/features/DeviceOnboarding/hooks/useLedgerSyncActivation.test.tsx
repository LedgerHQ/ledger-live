import React from "react";
import { mockKeyRingTreeRecord } from "@domain/entity-key-ring/schema.mock";
import type { KeyRingActivation } from "@features/platform-key-ring";
import { keyRingTreeUpdateFixture } from "@features/platform-key-ring/testing";
import { act, render, renderHook, screen, withFlagOverrides } from "tests/testSetup";
import { useLedgerSyncActivation } from "./useLedgerSyncActivation";

type RunHandlers = {
  onResult: (result: KeyRingActivation) => void;
  onJobStateChanged: (jobState: { type: string }) => void;
};

const activation: KeyRingActivation = {
  outcome: "created",
  tree: keyRingTreeUpdateFixture(mockKeyRingTreeRecord()),
};

let handlers: RunHandlers | null = null;
let userCancel: (() => void) | null = null;
let runMountCount = 0;
let runExpectedSessionId: string | null | undefined;
let mockHasMemberKey = true;
let mockVisualPending = false;
const mockTrackActivated = jest.fn();

jest.mock("@features/platform-device-intent", () => ({
  createIntent: (_definition: unknown, _input: unknown, runHandlers: RunHandlers) => {
    handlers = runHandlers;
    return {};
  },
}));

jest.mock("@features/platform-key-ring", () => ({
  ...jest.requireActual("@features/platform-key-ring"),
  acceptKeyRingResult: (action: unknown) => (dispatch: (action: unknown) => void) => {
    dispatch(action);
    return true;
  },
}));

jest.mock("LLD/features/WalletSync/deviceIntents/LedgerSyncIntentRun", () => ({
  LedgerSyncIntentRun: ({
    createRunIntent,
    onUserCancel,
    expectedSessionId,
  }: {
    createRunIntent: () => unknown;
    onUserCancel: () => void;
    expectedSessionId?: string | null;
  }) => {
    runExpectedSessionId = expectedSessionId;
    React.useState(createRunIntent);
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
jest.mock("LLD/features/WalletSync/hooks/useKeyRingClient", () => ({
  useKeyRingClient: () => ({}),
}));
jest.mock("LLD/features/WalletSync/hooks/useInitMemberCredentials", () => ({
  useInitMemberCredentials: () => ({ hasMemberKey: mockHasMemberKey }),
}));
jest.mock("LLD/features/WalletSync/hooks/useOnTrustchainJoined", () => ({
  trackLedgerSyncActivated: () => mockTrackActivated(),
}));
jest.mock("LLD/features/WalletSync/components/WalletSyncContext", () => ({
  useWalletSyncUserState: () => ({ visualPending: mockVisualPending }),
}));

const SETTLE_MS = 1000 + 1000 + 500;

function renderActivation(initialTimeout?: number, deviceSessionId: string | null = "session-1") {
  const initialProps = { isOffered: true, deviceSessionId };
  return renderHook((props = initialProps) => useLedgerSyncActivation(props), {
    initialProps,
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
    userCancel = null;
    runMountCount = 0;
    runExpectedSessionId = undefined;
    mockHasMemberKey = true;
    mockVisualPending = false;
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("is idle and mounts no run before start", () => {
    const { result } = renderActivation();

    expect(result.current.status).toBe("idle");
    expect(result.current.activationRun).toBeNull();
  });

  it("uses the session at the offer, not an earlier setup session", () => {
    const { result, rerender } = renderHook(useLedgerSyncActivation, {
      initialProps: { isOffered: false, deviceSessionId: "before-update" },
    });
    rerender({ isOffered: true, deviceSessionId: "after-update" });
    act(() => result.current.start());
    render(<>{result.current.activationRun}</>);

    expect(runExpectedSessionId).toBe("after-update");
  });

  it.each([null, "another-session"])(
    "keeps the setup session when it changes to %s during activation",
    deviceSessionId => {
      const { result, rerender } = renderActivation();
      act(() => result.current.start());
      const view = render(<>{result.current.activationRun}</>);
      expect(runExpectedSessionId).toBe("session-1");

      rerender({ isOffered: true, deviceSessionId });
      view.rerender(<>{result.current.activationRun}</>);

      expect(screen.getByTestId("ledger-sync-run")).toBeInTheDocument();
      expect(runExpectedSessionId).toBe("session-1");
    },
  );

  it("requests only the original session if another device connects before the click", () => {
    const { result, rerender } = renderActivation();
    rerender({ isOffered: true, deviceSessionId: "another-session" });
    act(() => result.current.start());
    render(<>{result.current.activationRun}</>);

    expect(runExpectedSessionId).toBe("session-1");
  });

  it("waits for another click when a new offer opens", () => {
    const { result, rerender } = renderActivation();
    act(() => result.current.start());
    rerender({ isOffered: false, deviceSessionId: null });
    rerender({ isOffered: true, deviceSessionId: "another-session" });

    expect(result.current.status).toBe("idle");
    expect(result.current.activationRun).toBeNull();
  });

  it("keeps a missing session even if another device connects before the click", () => {
    const { result, rerender } = renderActivation(undefined, null);
    rerender({ isOffered: true, deviceSessionId: "another-session" });

    act(() => result.current.start());
    render(<>{result.current.activationRun}</>);

    expect(runExpectedSessionId).toBeNull();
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

    act(() => handlers?.onResult(activation));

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

    act(() => handlers?.onResult(activation));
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
    act(() => handlers?.onResult(activation));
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

    act(() => handlers?.onResult(activation));
    act(() => {
      jest.advanceTimersByTime(SETTLE_MS);
    });

    expect(result.current.status).toBe("synchronizing");
  });

  it("tracks the activation once when the result is delivered twice", () => {
    const { result } = renderActivation();
    act(() => result.current.start());
    render(<>{result.current.activationRun}</>);

    act(() => handlers?.onResult(activation));
    act(() => handlers?.onResult(activation));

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

  it("waits for the member key before mounting the run", () => {
    mockHasMemberKey = false;
    const { result } = renderActivation();

    act(() => result.current.start());

    expect(result.current.activationRun).toBeNull();
    expect(runMountCount).toBe(0);
  });
});
