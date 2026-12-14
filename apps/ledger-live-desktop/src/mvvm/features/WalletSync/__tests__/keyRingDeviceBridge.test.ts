import { device } from "@ledgerhq/hw-ledger-key-ring-protocol";
import { DmkCompatTransport } from "@ledgerhq/live-dmk-shared";
import { getEnv, setEnv } from "@shared/env";
import { mockKeyRingState } from "@domain/entity-key-ring/slice.mock";
import { selectKeyRingSession, type KeyRingClient } from "@features/platform-key-ring";
import { renderHook } from "tests/testSetup";
import { buildDeviceConnection } from "../deviceIntents/__tests__/ledgerSyncIntentTestKit";
import { useKeyRingClient } from "../hooks/useKeyRingClient";

jest.mock("../hooks/useInstanceName", () => ({
  useInstanceName: () => "Desktop instance",
}));

const originalMockEnv = getEnv("MOCK");
const DEVICE_JOB_STARTED = new Error("the device job started");

/** Runs one device job on `client` and returns the transport the job received. */
async function transportOfDeviceJob(client: KeyRingClient): Promise<unknown> {
  const apdu = jest.spyOn(device, "apdu").mockImplementation(() => {
    throw DEVICE_JOB_STARTED;
  });
  try {
    await client
      .activate(selectKeyRingSession({ trustchain: mockKeyRingState() }), {})
      .catch(() => undefined);
    expect(apdu).toHaveBeenCalledTimes(1);
    return apdu.mock.calls[0][0];
  } finally {
    apdu.mockRestore();
  }
}

describe("keyRingDeviceBridge", () => {
  beforeEach(() => {
    setEnv("MOCK", "");
  });

  afterEach(() => {
    setEnv("MOCK", originalMockEnv);
  });

  it("should run the device jobs of a device session on a DMK transport of that session", async () => {
    const { result } = renderHook(() => useKeyRingClient());
    const connection = buildDeviceConnection("session-1");

    const transport = await transportOfDeviceJob(result.current.forDeviceSession(connection));

    expect(transport).toBeInstanceOf(DmkCompatTransport);
    expect(transport).toMatchObject({ dmk: connection.dmk, sessionId: "session-1" });
  });

  it("should give each device session its own transport", async () => {
    const { result } = renderHook(() => useKeyRingClient());
    const first = buildDeviceConnection("session-1");
    const second = buildDeviceConnection("session-2");

    const firstTransport = await transportOfDeviceJob(result.current.forDeviceSession(first));
    const secondTransport = await transportOfDeviceJob(result.current.forDeviceSession(second));

    expect(firstTransport).not.toBe(secondTransport);
    expect(firstTransport).toMatchObject({ dmk: first.dmk, sessionId: "session-1" });
    expect(secondTransport).toMatchObject({ dmk: second.dmk, sessionId: "session-2" });
  });
});
