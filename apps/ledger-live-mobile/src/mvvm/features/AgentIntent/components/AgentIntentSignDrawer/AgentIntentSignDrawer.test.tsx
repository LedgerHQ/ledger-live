import React from "react";
import type { Account } from "@ledgerhq/types-live";
import { useAgentIntentSignOrchestration } from "@features/platform-intent-agent-intent-sign/react";
import { render } from "@tests/test-renderer";
import { agentIntents } from "~/mocks/agentIntent/data";
import { AgentIntentSignDrawer } from ".";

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

const [intent] = agentIntents;
const TARGET = {
  account: { id: "js:2:ethereum:0x71C7" } as Account,
  derivationPath: "44'/60'/0'/0/0",
  signer: { family: "evm", signTransaction: jest.fn() },
} as const;

function mockInitializationInput(deviceInitializationInput: unknown) {
  jest.mocked(useAgentIntentSignOrchestration).mockReturnValue({
    deviceInitializationInput,
    intent: {},
    onIntentJobComplete: jest.fn(),
    onUserCancel: jest.fn(),
  } as unknown as ReturnType<typeof useAgentIntentSignOrchestration>);
}

function renderDrawer(onOpened: () => void) {
  const drawer = (
    <AgentIntentSignDrawer
      intentId={intent.id}
      target={TARGET}
      isOpen
      onOpenExplorer={undefined}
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
});
