import React from "react";
import { Text } from "react-native";
import { act, render, screen, withFlagOverrides } from "@tests/test-renderer";
import { AgentIntentIdentityGate } from "../AgentIntentIdentityGate";
import { useApp18IdentityStep } from "../useApp18IdentityStep";

jest.mock("../useApp18IdentityStep", () => ({ useApp18IdentityStep: jest.fn() }));

const restore = jest.fn<Promise<unknown>, []>();
const onLeave = jest.fn();

function renderGate(outcome: Promise<unknown>) {
  restore.mockReturnValue(outcome);
  jest
    .mocked(useApp18IdentityStep)
    .mockReturnValue({ restore } as unknown as ReturnType<typeof useApp18IdentityStep>);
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

  it("should show a loader, not the screens, while the identity is restored", () => {
    renderGate(new Promise(() => undefined));

    expect(screen.getByTestId("agent-intent-loading")).toBeVisible();
    expect(screen.queryByText("agents list")).toBeNull();
  });

  it("should render the screens once restored, also without any identity", async () => {
    renderGate(Promise.resolve(undefined));

    expect(await screen.findByText("agents list")).toBeVisible();
    expect(screen.queryByTestId("agent-intent-identity-gate")).toBeNull();
  });

  it("should offer a retry after a failure, and a way out", async () => {
    const { user } = renderGate(Promise.reject(new Error("backend unavailable")));
    await act(async () => undefined);

    expect(screen.queryByText("agents list")).toBeNull();
    await user.press(screen.getByText("Try again"));
    await user.press(screen.getByRole("button", { name: "Close" }));

    expect(restore).toHaveBeenCalledTimes(2);
    expect(onLeave).toHaveBeenCalledTimes(1);
  });
});
