import React from "react";
import type { AgentIntentSwapOperation } from "@domain/entity-agent-intent";
import { mockSwapOperation } from "@domain/entity-agent-intent/schema.mock";
import type { Account } from "@ledgerhq/types-live";
import { useAgentIntentSignOrchestration } from "@features/platform-intent-agent-intent-sign/react";
import { buildDeviceInitializationInput } from "LLM/components/DeviceIntentExecutor";
import { FlowName } from "@ledgerhq/live-common/device-action/utils";
import { render } from "@tests/test-renderer";
import { agentIntents } from "~/mocks/agentIntent/data";
import { AgentIntentSignDrawer } from ".";
import { useAgentIntentSwapPreparation } from "./useAgentIntentSwapPreparation";

jest.mock("@features/platform-intent-agent-intent-sign/react", () => ({
  useAgentIntentSignOrchestration: jest.fn(),
}));
jest.mock("LLM/components/DeviceIntentExecutor", () => ({
  buildDeviceInitializationInput: jest.fn(),
  DeviceIntentExecutor: () => null,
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

function mockInitializationInput(deviceInitializationInput: unknown) {
  jest.mocked(useAgentIntentSignOrchestration).mockReturnValue({
    deviceInitializationInput,
    intent: {},
    onIntentJobComplete: jest.fn(),
    onUserCancel: jest.fn(),
  } as unknown as ReturnType<typeof useAgentIntentSignOrchestration>);
}

const prepareSwap = jest.fn();

beforeEach(() => {
  jest
    .mocked(useAgentIntentSwapPreparation)
    .mockImplementation(swap => (swap ? prepareSwap : undefined));
  jest.mocked(buildDeviceInitializationInput).mockClear();
});

function renderDrawer(onOpened: () => void, swap?: AgentIntentSwapOperation) {
  const drawer = (
    <AgentIntentSignDrawer
      intentId={intent.id}
      target={TARGET}
      swap={swap}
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

  it("should prepare a swap and sign it with its provider's plugin next to the coin app", async () => {
    mockInitializationInput(null);
    const swap = mockSwapOperation({ provider: "velora" });

    renderDrawer(jest.fn(), swap);
    await orchestrationParams().buildDeviceInitializationInput();

    expect(useAgentIntentSwapPreparation).toHaveBeenLastCalledWith(swap, TARGET.account);
    expect(orchestrationParams().prepareSwap).toBe(prepareSwap);
    expect(buildDeviceInitializationInput).toHaveBeenCalledWith({
      appRequest: { account: TARGET.account, dependencies: [{ appName: "Velora" }] },
      flow: FlowName.swap,
    });
  });

  it("should sign a swap with no plugin in the coin app alone", async () => {
    mockInitializationInput(null);

    renderDrawer(jest.fn(), mockSwapOperation({ provider: "lifi" }));
    await orchestrationParams().buildDeviceInitializationInput();

    expect(buildDeviceInitializationInput).toHaveBeenCalledWith({
      appRequest: { account: TARGET.account },
      flow: FlowName.swap,
    });
  });
});
