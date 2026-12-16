import React from "react";
import { Text } from "react-native";
import type { App18IdentityStepState } from "@features/platform-agent-intent";
import type { AddMemberIntent } from "@features/platform-intent-wallet-sync";
import { render, screen, withFlagOverrides } from "@tests/test-renderer";
import { AgentIntentIdentityGate } from "../AgentIntentIdentityGate";
import { useApp18IdentityStep } from "../useApp18IdentityStep";

jest.mock("../useApp18IdentityStep", () => ({ useApp18IdentityStep: jest.fn() }));

const start = jest.fn(() => Promise.resolve());
const cancel = jest.fn();
const onLeave = jest.fn();

type IdentityState = App18IdentityStepState<AddMemberIntent>;

function renderGate(state: IdentityState, element: React.JSX.Element | null = null) {
  jest.mocked(useApp18IdentityStep).mockReturnValue({ state, start, cancel, element });
  return render(
    <AgentIntentIdentityGate onLeave={onLeave}>
      <Text>agents list</Text>
    </AgentIntentIdentityGate>,
    { overrideInitialState: withFlagOverrides({ lwmAgentIntentAuth: { enabled: true } }) },
  );
}

describe("AgentIntentIdentityGate", () => {
  const initialMswEnabled = process.env.MSW_ENABLED;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.MSW_ENABLED = "false";
  });

  afterAll(() => {
    process.env.MSW_ENABLED = initialMswEnabled;
  });

  it("should show a loader and the device step, not the screens, while the identity is created", () => {
    renderGate({ status: "device-step", step: {} as AddMemberIntent }, <Text>device step</Text>);

    expect(screen.getByTestId("agent-intent-loading")).toBeVisible();
    expect(screen.getByText("device step")).toBeVisible();
    expect(screen.queryByText("agents list")).toBeNull();
  });

  it("should render the screens once the identity is ready", () => {
    renderGate({ status: "ready", identity: {} as never });

    expect(screen.getByText("agents list")).toBeVisible();
    expect(screen.queryByTestId("agent-intent-identity-gate")).toBeNull();
  });

  it("should offer a retry after a failure, and a way out", async () => {
    const { user } = renderGate({ status: "failed", error: new Error("backend unavailable") });

    expect(screen.queryByText("agents list")).toBeNull();
    await user.press(screen.getByText("Try again"));
    await user.press(screen.getByRole("button", { name: "Close" }));

    expect(start).toHaveBeenCalledTimes(2);
    expect(onLeave).toHaveBeenCalledTimes(1);
  });
});
