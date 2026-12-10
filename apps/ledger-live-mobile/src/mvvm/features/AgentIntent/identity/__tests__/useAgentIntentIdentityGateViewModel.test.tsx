import React from "react";
import type { App18IdentityStepState } from "@features/platform-agent-intent";
import type { AddMemberIntent } from "@features/platform-intent-wallet-sync";
import { act, renderHook, withFlagOverrides } from "@tests/test-renderer";
import { useAgentIntentIdentityGateViewModel } from "../useAgentIntentIdentityGateViewModel";
import { useApp18IdentityStep } from "../useApp18IdentityStep";

jest.mock("../useApp18IdentityStep", () => ({ useApp18IdentityStep: jest.fn() }));

const start = jest.fn(() => Promise.resolve());
const cancel = jest.fn();
const deviceElement = <div>device step</div>;

type IdentityState = App18IdentityStepState<AddMemberIntent>;

const READY: IdentityState = {
  status: "ready",
  identity: { memberCredentials: { pubkey: "pub", privatekey: "priv" }, trustchain: null },
} as unknown as IdentityState;
const DEVICE_STEP = { status: "device-step", step: {} } as unknown as IdentityState;
const FAILED: IdentityState = { status: "failed", error: new Error("backend unavailable") };

function mockIdentityStep(state: IdentityState, element: React.JSX.Element | null = null) {
  jest.mocked(useApp18IdentityStep).mockReturnValue({ state, start, cancel, element });
}

function renderGate(isAuthEnabled = true) {
  return renderHook(() => useAgentIntentIdentityGateViewModel(), {
    overrideInitialState: withFlagOverrides({ lwmAgentIntentAuth: { enabled: isAuthEnabled } }),
  });
}

describe("useAgentIntentIdentityGateViewModel", () => {
  const initialMswEnabled = process.env.MSW_ENABLED;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.MSW_ENABLED = "false";
    mockIdentityStep({ status: "idle" });
  });

  afterAll(() => {
    process.env.MSW_ENABLED = initialMswEnabled;
  });

  it("should let the screens through without starting when the auth flag is off", () => {
    const { result } = renderGate(false);

    expect(result.current.status).toBe("open");
    expect(start).not.toHaveBeenCalled();
  });

  it("should let the screens through without starting when MSW is enabled", () => {
    process.env.MSW_ENABLED = "true";

    const { result } = renderGate();

    expect(result.current.status).toBe("open");
    expect(start).not.toHaveBeenCalled();
  });

  it("should start the identity step once on the first visit and show a loader meanwhile", () => {
    const { result, rerender } = renderGate();

    expect(result.current.status).toBe("loading");
    rerender({});
    expect(start).toHaveBeenCalledTimes(1);
  });

  it("should keep loading through resolving, the device step and completing", () => {
    const { result, rerender } = renderGate();

    for (const state of [
      { status: "resolving" },
      DEVICE_STEP,
      { status: "completing" },
    ] as IdentityState[]) {
      mockIdentityStep(state, deviceElement);
      rerender({});
      expect(result.current.status).toBe("loading");
      expect(result.current.element).toBe(deviceElement);
    }
  });

  it("should open the screens once the identity is ready", () => {
    const { result, rerender } = renderGate();

    mockIdentityStep(READY);
    rerender({});

    expect(result.current.status).toBe("open");
  });

  it("should fail with the identity error and retry through start", async () => {
    const { result, rerender } = renderGate();
    mockIdentityStep(FAILED);
    rerender({});

    expect(result.current.status).toBe("failed");
    await act(() => result.current.start());

    expect(start).toHaveBeenCalledTimes(2);
  });

  it("should prompt instead of restarting when the user cancelled the device step", () => {
    const { result, rerender } = renderGate();
    mockIdentityStep(DEVICE_STEP, deviceElement);
    rerender({});

    mockIdentityStep({ status: "idle" });
    rerender({});

    expect(result.current.status).toBe("prompt");
    expect(start).toHaveBeenCalledTimes(1);
  });

  it("should cancel the identity step when leaving", () => {
    const { unmount } = renderGate();

    unmount();

    expect(cancel).toHaveBeenCalled();
  });
});
