import React from "react";
import { render, waitFor } from "tests/testSetup";
import {
  buildDeviceInitializationInput,
  DeviceIntentExecutor,
} from "LLD/components/DeviceIntentExecutor";
import { getKeyRingDeviceInitialization } from "@features/platform-key-ring";
import { buildAddMemberIntent, INITIALIZATION_INPUT } from "./__tests__/ledgerSyncIntentTestKit";
import { LedgerSyncDeviceIntentExecutorLWD } from "./LedgerSyncDeviceIntentExecutorLWD";
import { LedgerSyncIntentRun } from "./LedgerSyncIntentRun";

jest.mock("@features/platform-key-ring", () => ({
  ...jest.requireActual("@features/platform-key-ring"),
  getKeyRingDeviceInitialization: jest.fn(),
}));

jest.mock("LLD/components/DeviceIntentExecutor", () => ({
  buildDeviceInitializationInput: jest.fn(),
  DeviceIntentExecutor: jest.fn(() => null),
}));

const intent = buildAddMemberIntent();

describe("LedgerSyncDeviceIntentExecutorLWD", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest
      .mocked(getKeyRingDeviceInitialization)
      .mockReturnValue({ kind: "app", appRequest: { appName: "Ledger Sync" } });
  });

  it("should run the intent in the Ledger Sync app under the ledger_sync source flow", async () => {
    jest.mocked(buildDeviceInitializationInput).mockResolvedValue(INITIALIZATION_INPUT);

    render(<LedgerSyncDeviceIntentExecutorLWD intent={intent} onUserCancel={jest.fn()} />);

    await waitFor(() => expect(DeviceIntentExecutor).toHaveBeenCalled());
    expect(buildDeviceInitializationInput).toHaveBeenCalledWith({
      kind: "app",
      appRequest: { appName: "Ledger Sync" },
    });
    expect(jest.mocked(DeviceIntentExecutor).mock.calls.at(-1)?.[0]).toMatchObject({
      enabled: true,
      sourceFlow: "ledger_sync",
      deviceConnectionParams: { acceptedDeviceModelIds: [] },
      deviceInitializationInput: INITIALIZATION_INPUT,
      intent,
    });
  });

  it("passes the setup session from the Sync run to the desktop executor", async () => {
    jest.mocked(buildDeviceInitializationInput).mockResolvedValue(INITIALIZATION_INPUT);
    render(
      <LedgerSyncIntentRun
        createRunIntent={() => intent}
        onUserCancel={jest.fn()}
        expectedSessionId="setup-session"
      />,
    );

    await waitFor(() =>
      expect(
        jest.mocked(DeviceIntentExecutor).mock.calls.at(-1)?.[0].deviceConnectionParams,
      ).toMatchObject({ expectedSessionId: "setup-session" }),
    );
  });

  it("should give the flow back when the initialization input cannot be built", async () => {
    jest.mocked(buildDeviceInitializationInput).mockRejectedValue(new Error("no app"));
    const onUserCancel = jest.fn();

    render(<LedgerSyncDeviceIntentExecutorLWD intent={intent} onUserCancel={onUserCancel} />);

    await waitFor(() => expect(onUserCancel).toHaveBeenCalledTimes(1));
    expect(DeviceIntentExecutor).not.toHaveBeenCalled();
  });

  it("should report the device as unsupported when the key ring needs an OS feature", async () => {
    jest
      .mocked(getKeyRingDeviceInitialization)
      .mockReturnValue({ kind: "os-feature", feature: "lkrp-v2" });
    const onJobStateChanged = jest.fn();
    const unsupportedIntent = { ...intent, onJobStateChanged };

    render(
      <LedgerSyncDeviceIntentExecutorLWD intent={unsupportedIntent} onUserCancel={jest.fn()} />,
    );

    await waitFor(() =>
      expect(onJobStateChanged).toHaveBeenCalledWith(
        expect.objectContaining({ type: "failed", reason: "device-unsupported" }),
      ),
    );
    expect(buildDeviceInitializationInput).not.toHaveBeenCalled();
    expect(DeviceIntentExecutor).not.toHaveBeenCalled();
  });
});
