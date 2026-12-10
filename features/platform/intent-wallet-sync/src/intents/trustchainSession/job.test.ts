import { DeviceModelId } from "@ledgerhq/device-management-kit";
import type { DeviceConnectionResult } from "@features/platform-device-intent";
import { createLedgerSyncResultOrder } from "../../ledgerSyncResultOrder";
import {
  failedState,
  fakeTrustchainSdk,
  namedError,
  recordJob,
} from "../../internals/ledgerSyncJobTestKit";
import { trustchainSessionIntentJob } from "./job";
import type { TrustchainSession } from "./types";

const CONNECTION = {
  dmk: {} as never,
  sessionId: "session-1",
  connectedDevice: { modelId: DeviceModelId.FLEX } as never,
  compatDeviceId: "compat-1",
  compatDeviceName: "Ledger Flex",
  compatDeviceWired: false,
} satisfies DeviceConnectionResult;

const SDK = fakeTrustchainSdk({});

function startJob(run: (session: TrustchainSession) => Promise<void>) {
  const onResult = jest.fn();
  const createSessionSdk = jest.fn(() => SDK);
  const job$ = trustchainSessionIntentJob({
    deviceConnectionResult: CONNECTION,
    deviceExtractedContext: {} as never,
    input: { createSessionSdk, resultOrder: createLedgerSyncResultOrder(), run },
    onResult,
  });
  return { ...recordJob(job$), onResult, createSessionSdk };
}

describe("trustchainSessionIntentJob", () => {
  it("should run on the session SDK, device and connection, then complete", async () => {
    const run = jest.fn(async () => undefined);
    const { ended, onResult, createSessionSdk } = startJob(run);

    expect((await ended()).map(({ type }) => type)).toEqual(["pending", "completed"]);
    expect(createSessionSdk).toHaveBeenCalledWith(CONNECTION);
    expect(run).toHaveBeenCalledWith({
      sdk: SDK,
      deviceId: "compat-1",
      callbacks: expect.any(Object),
      connection: CONNECTION,
    });
    expect(onResult).toHaveBeenCalledTimes(1);
  });

  it("should run again on retry after a refusal on the device", async () => {
    const run = jest
      .fn<Promise<void>, [TrustchainSession]>()
      .mockRejectedValueOnce(namedError("UserRefusedOnDevice"))
      .mockResolvedValueOnce(undefined);
    const { waitFor, ended } = startJob(run);

    (await waitFor("device-rejected")).retry();

    expect((await ended()).at(-1)?.type).toBe("completed");
    expect(run).toHaveBeenCalledTimes(2);
  });

  it("should fail with the error the run threw", async () => {
    const error = namedError("AgentRequestExpiredError");
    const { ended, onResult } = startJob(() => Promise.reject(error));

    expect((await ended()).at(-1)).toEqual(failedState("unknown", error));
    expect(onResult).not.toHaveBeenCalled();
  });
});
