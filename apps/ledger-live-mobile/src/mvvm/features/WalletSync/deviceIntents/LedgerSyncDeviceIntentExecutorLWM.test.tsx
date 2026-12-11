import React from "react";
import { render, waitFor } from "@tests/test-renderer";
import {
  getKeyRingDeviceInitialization,
  keyRingDeviceUnsupportedFailure,
} from "@features/platform-key-ring";
import {
  buildDeviceInitializationInput,
  DeviceIntentExecutor,
} from "LLM/components/DeviceIntentExecutor";
import { buildAddMemberIntent, INITIALIZATION_INPUT } from "./__tests__/ledgerSyncIntentTestKit";
import { LedgerSyncDeviceIntentExecutorLWM } from "./LedgerSyncDeviceIntentExecutorLWM";

jest.mock("@features/platform-key-ring", () => {
  const actual = jest.requireActual("@features/platform-key-ring");
  return {
    ...actual,
    getKeyRingDeviceInitialization: jest.fn(actual.getKeyRingDeviceInitialization),
  };
});

jest.mock("LLM/components/DeviceIntentExecutor", () => ({
  buildDeviceInitializationInput: jest.fn(),
  DeviceIntentExecutor: jest.fn(() => null),
}));

const intent = buildAddMemberIntent();

describe("LedgerSyncDeviceIntentExecutorLWM", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should run the intent in the Ledger Sync app under the ledger_sync source flow", async () => {
    jest.mocked(buildDeviceInitializationInput).mockResolvedValue(INITIALIZATION_INPUT);

    render(<LedgerSyncDeviceIntentExecutorLWM intent={intent} onUserCancel={jest.fn()} />);

    await waitFor(() => expect(DeviceIntentExecutor).toHaveBeenCalled());
    expect(buildDeviceInitializationInput).toHaveBeenCalledWith(getKeyRingDeviceInitialization());
    expect(jest.mocked(DeviceIntentExecutor).mock.calls.at(-1)?.[0]).toMatchObject({
      enabled: true,
      sourceFlow: "ledger_sync",
      deviceConnectionParams: { acceptedDeviceModelIds: [] },
      deviceInitializationInput: INITIALIZATION_INPUT,
      intent,
    });
  });

  it("should give the flow back when the initialization input cannot be built", async () => {
    jest.mocked(buildDeviceInitializationInput).mockRejectedValue(new Error("no app"));
    const onUserCancel = jest.fn();

    render(<LedgerSyncDeviceIntentExecutorLWM intent={intent} onUserCancel={onUserCancel} />);

    await waitFor(() => expect(onUserCancel).toHaveBeenCalledTimes(1));
    expect(DeviceIntentExecutor).not.toHaveBeenCalled();
  });

  it("should fail the intent as device-unsupported, without building the initialization input, when the device needs an OS feature", async () => {
    const initialization = {
      kind: "os-feature",
      feature: "lkrp",
      minimumOsVersion: "2.0.0",
    } as const;
    jest.mocked(getKeyRingDeviceInitialization).mockReturnValueOnce(initialization);
    const onJobStateChanged = jest.fn();
    const onIntentJobStateChanged = jest.fn();

    render(
      <LedgerSyncDeviceIntentExecutorLWM
        intent={{ ...intent, onJobStateChanged }}
        onUserCancel={jest.fn()}
        onIntentJobStateChanged={onIntentJobStateChanged}
      />,
    );

    const failure = keyRingDeviceUnsupportedFailure(initialization);
    await waitFor(() => expect(onIntentJobStateChanged).toHaveBeenCalledTimes(1));
    expect(failure).toMatchObject({ type: "failed", reason: "device-unsupported" });
    expect(onIntentJobStateChanged).toHaveBeenCalledWith(failure);
    expect(onJobStateChanged).toHaveBeenCalledTimes(1);
    expect(onJobStateChanged).toHaveBeenCalledWith(failure);
    expect(buildDeviceInitializationInput).not.toHaveBeenCalled();
    expect(DeviceIntentExecutor).not.toHaveBeenCalled();
  });
});
