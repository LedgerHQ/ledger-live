import React from "react";
import type { AgentIntentSwapOperation } from "@domain/entity-agent-intent";
import { mockSwapOperation } from "@domain/entity-agent-intent/schema.mock";
import type { Account } from "@ledgerhq/types-live";
import { useGetAgentIntentQuery } from "@domain/api-agent-intent";
import type { AgentIntentSignIntentJobState } from "@features/platform-intent-agent-intent-sign";
import { useAgentIntentSignOrchestration } from "@features/platform-intent-agent-intent-sign/react";
import {
  buildDeviceInitializationInput,
  type DeviceIntentExecutor,
} from "LLM/components/DeviceIntentExecutor";
import { FlowName } from "@ledgerhq/live-common/device-action/utils";
import { act, fireEvent, render, screen } from "@tests/test-renderer";
import { agentIntents } from "~/mocks/agentIntent/data";
import { AgentIntentSignDrawer } from ".";
import { useAgentIntentSwapPreparation } from "./useAgentIntentSwapPreparation";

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
jest.mock("./useAgentIntentSwapPreparation", () => ({ useAgentIntentSwapPreparation: jest.fn() }));

const [intent] = agentIntents;
const TARGET = {
  account: { id: "js:2:ethereum:0x71C7" } as Account,
  derivationPath: "44'/60'/0'/0/0",
  signer: { family: "evm", signTransaction: jest.fn() },
} as const;

function orchestrationParams() {
  return jest.mocked(useAgentIntentSignOrchestration).mock.lastCall![0];
}

const onIntentJobComplete = jest.fn();
const onUserCancel = jest.fn();
const onJobStateChanged = jest.fn();

function mockInitializationInput(deviceInitializationInput: unknown) {
  jest.mocked(useAgentIntentSignOrchestration).mockReturnValue({
    deviceInitializationInput,
    intent: {},
    onIntentJobComplete,
    onUserCancel,
  } as unknown as ReturnType<typeof useAgentIntentSignOrchestration>);
}

const prepareSwap = jest.fn();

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
  onJobStateChanged.mockClear();
  jest
    .mocked(useAgentIntentSwapPreparation)
    .mockImplementation(swap => (swap ? prepareSwap : undefined));
  jest.mocked(buildDeviceInitializationInput).mockClear();
  jest
    .mocked(useGetAgentIntentQuery)
    .mockReturnValue({ data: undefined } as unknown as ReturnType<typeof useGetAgentIntentQuery>);
});

function renderDrawer(onOpened: () => void, swap?: AgentIntentSwapOperation) {
  const drawer = (
    <AgentIntentSignDrawer
      intentId={intent.id}
      target={TARGET}
      swap={swap}
      isOpen
      onOpened={onOpened}
      onJobStateChanged={onJobStateChanged}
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

  it("should sign a send in the coin app, with no swap to prepare", async () => {
    mockInitializationInput(null);

    renderDrawer(jest.fn());
    await orchestrationParams().buildDeviceInitializationInput();

    expect(orchestrationParams().prepareSwap).toBeUndefined();
    expect(buildDeviceInitializationInput).toHaveBeenCalledWith({
      appRequest: { account: TARGET.account },
      flow: FlowName.send,
    });
  });

  it.each(["velora", "oneinch", "lifi"])(
    "should prepare a %s swap and sign it in the coin app alone",
    async provider => {
      mockInitializationInput(null);
      const swap = mockSwapOperation({ provider });

      renderDrawer(jest.fn(), swap);
      await orchestrationParams().buildDeviceInitializationInput();

      expect(useAgentIntentSwapPreparation).toHaveBeenLastCalledWith(swap, TARGET.account);
      expect(orchestrationParams().prepareSwap).toBe(prepareSwap);
      expect(buildDeviceInitializationInput).toHaveBeenCalledWith({
        appRequest: { account: TARGET.account },
        flow: FlowName.swap,
      });
    },
  );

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

  it("should report a refusal and keep the device executor running, so it can be retried", () => {
    mockInitializationInput({ appName: "Ethereum" });
    renderDrawer(jest.fn());
    const refused = { type: "refused", retry: jest.fn() } as const;

    act(() => executor().onIntentJobStateChanged?.(refused));

    expect(onJobStateChanged).toHaveBeenLastCalledWith(refused);
    expect(executor().enabled).toBe(true);
  });
});
