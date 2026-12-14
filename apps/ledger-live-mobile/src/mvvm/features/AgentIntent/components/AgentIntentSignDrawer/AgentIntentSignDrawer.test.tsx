import React from "react";
import type { Account } from "@ledgerhq/types-live";
import { useGetAgentIntentQuery } from "@domain/api-agent-intent";
import type { AgentIntentSignIntentJobState } from "@features/platform-intent-agent-intent-sign";
import { useAgentIntentSignOrchestration } from "@features/platform-intent-agent-intent-sign/react";
import { act, fireEvent, render, screen } from "@tests/test-renderer";
import type { DeviceIntentExecutor } from "LLM/components/DeviceIntentExecutor";
import { agentIntents } from "~/mocks/agentIntent/data";
import { AgentIntentSignDrawer } from ".";

type ExecutorProps = React.ComponentProps<typeof DeviceIntentExecutor>;

let mockExecutorProps: ExecutorProps | undefined;
jest.mock("@features/platform-intent-agent-intent-sign/react", () => ({
  useAgentIntentSignOrchestration: jest.fn(),
}));
jest.mock("@domain/api-agent-intent", () => ({
  ...jest.requireActual("@domain/api-agent-intent"),
  useGetAgentIntentQuery: jest.fn(),
}));
jest.mock("LLM/components/DeviceIntentExecutor", () => ({
  buildDeviceInitializationInput: jest.fn(),
  DeviceIntentExecutor: (props: ExecutorProps) => {
    mockExecutorProps = props;
    return props.enabled ? null : props.contentWhileDisabled;
  },
}));
jest.mock("../../deviceIntents/agentIntentSign/intentLWMDefinition", () => ({
  agentIntentSignIntentLWMDefinition: {},
}));

const [intent] = agentIntents;
const TARGET = {
  account: { id: "js:2:ethereum:0x71C7" } as Account,
  derivationPath: "44'/60'/0'/0/0",
  signer: { family: "evm", signTransaction: jest.fn() },
} as const;

const onIntentJobComplete = jest.fn();
const onUserCancel = jest.fn();

function mockInitializationInput(deviceInitializationInput: unknown) {
  jest.mocked(useAgentIntentSignOrchestration).mockReturnValue({
    deviceInitializationInput,
    intent: {},
    onIntentJobComplete,
    onUserCancel,
  } as unknown as ReturnType<typeof useAgentIntentSignOrchestration>);
}

function executor(): ExecutorProps {
  if (!mockExecutorProps) throw new Error("The device intent executor is not rendered");
  return mockExecutorProps;
}

function finishJob(jobState: AgentIntentSignIntentJobState) {
  act(() => {
    executor().onIntentJobStateChanged?.(jobState);
    executor().onIntentJobComplete?.();
  });
}

beforeEach(() => {
  mockExecutorProps = undefined;
  onIntentJobComplete.mockClear();
  onUserCancel.mockClear();
  jest
    .mocked(useGetAgentIntentQuery)
    .mockReturnValue({ data: undefined } as unknown as ReturnType<typeof useGetAgentIntentQuery>);
});

function renderDrawer(onOpened: () => void) {
  const drawer = (
    <AgentIntentSignDrawer
      intentId={intent.id}
      target={TARGET}
      isOpen
      onOpened={onOpened}
      onFinish={jest.fn()}
      onInitializationFailed={jest.fn()}
      onCancel={jest.fn()}
      onDismissed={jest.fn()}
    />
  );
  return { ...render(drawer), drawer };
}

describe("AgentIntentSignDrawer", () => {
  it("should report the opening once the device initialization input is ready", () => {
    mockInitializationInput({ appName: "Ethereum" });
    const onOpened = jest.fn();

    const { rerender, drawer } = renderDrawer(onOpened);
    rerender(drawer);

    expect(onOpened).toHaveBeenCalledTimes(1);
  });

  it("should not report an opening while the device initialization input is not built", () => {
    mockInitializationInput(null);
    const onOpened = jest.fn();

    renderDrawer(onOpened);

    expect(onOpened).not.toHaveBeenCalled();
  });

  it("should keep the sent transaction and stop the device executor once signing is over", () => {
    mockInitializationInput({ appName: "Ethereum" });
    renderDrawer(jest.fn());

    finishJob({ type: "submitted", transactionId: "0xabc", outcome: "success" });

    expect(onIntentJobComplete).toHaveBeenCalledTimes(1);
    expect(executor().enabled).toBe(false);
    expect(screen.getByTestId("agent-intent-sign-sent")).toBeVisible();
  });

  it("should close the kept result like the executor would", () => {
    mockInitializationInput({ appName: "Ethereum" });
    renderDrawer(jest.fn());
    finishJob({ type: "submitted", transactionId: "0xabc", outcome: "success" });

    fireEvent.press(screen.getByText("Close"));

    expect(onUserCancel).toHaveBeenCalledWith(null);
  });

  it("should keep the device executor running until signing is over", () => {
    mockInitializationInput({ appName: "Ethereum" });
    renderDrawer(jest.fn());

    act(() => executor().onIntentJobStateChanged?.({ type: "crafting" }));

    expect(executor().enabled).toBe(true);
  });
});
