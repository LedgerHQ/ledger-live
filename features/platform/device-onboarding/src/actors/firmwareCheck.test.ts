import { UnknownDAError, UserInteractionRequired } from "@ledgerhq/device-management-kit";
import {
  ResolveOsUpdatePathDeviceAction,
  type ResolveOsUpdatePathDAError,
  type ResolveOsUpdatePathDAIntermediateValue,
  type ResolveOsUpdatePathDAOutput,
} from "@ledgerhq/dmk-ledger-wallet";
import { DeviceActionStoppedError } from "../device/deviceAction";
import { isCatalogueUnreachable } from "../device/errors";
import { createRetryPolicy } from "../retry";
import { runActor, settle } from "../__tests__/actorHarness";
import { createFakeDeviceActionDmk, type FakeDeviceActionDmk } from "../tests/fakeDmk";
import type { AvailableFirmwareUpdate } from "../types";
import { firmwareCheck, mapOsUpdatePath, type FirmwareCheckEvent } from "./firmwareCheck";

type FakeFirmwareCheckDmk = FakeDeviceActionDmk<
  ResolveOsUpdatePathDAOutput,
  ResolveOsUpdatePathDAError,
  ResolveOsUpdatePathDAIntermediateValue
>;

const catalogueUnreachable = {
  _tag: "ResolveOsUpdatePathError",
  originalError: { _tag: "FetchError" },
} as unknown as ResolveOsUpdatePathDAError;

describe("mapOsUpdatePath", () => {
  it("reports the last step of the path as the available update", () => {
    const first = update("1.4.5");
    const last = update("1.5.0");

    expect(mapOsUpdatePath([first, last])).toEqual({
      type: "FIRMWARE_UPDATE_AVAILABLE",
      output: { availableUpdate: last },
    });
  });

  it("reports a device with an empty path as up to date", () => {
    expect(mapOsUpdatePath([])).toEqual({ type: "FIRMWARE_UP_TO_DATE" });
  });
});

describe("firmwareCheck", () => {
  it("resolves the OS update path without listing the apps", () => {
    const fake = createFake();
    const { stop } = start(fake);

    expect(fake.executeDeviceAction).toHaveBeenCalledWith({
      sessionId: "session",
      deviceAction: expect.any(ResolveOsUpdatePathDeviceAction),
    });
    stop();
  });

  it("reports the available update of an outdated device", async () => {
    const fake = createFake();
    const { received, stop } = start(fake);

    complete(fake, [availableUpdate]);
    await settle();

    expect(received).toEqual([
      {
        type: "FIRMWARE_UPDATE_AVAILABLE",
        output: { availableUpdate },
      },
    ]);
    stop();
  });

  it("reports a device already up to date", async () => {
    const fake = createFake();
    const { received, stop } = start(fake);

    complete(fake, []);
    await settle();

    expect(received).toEqual([{ type: "FIRMWARE_UP_TO_DATE" }]);
    stop();
  });

  it("reports a failed metadata read as a failed check", async () => {
    const fake = createFake();
    const { received, stop } = start(fake);

    const error = new UnknownDAError();
    fail(fake, error);
    await settle();

    expect(fake.executions).toHaveLength(1);
    expect(received).toEqual([{ type: "FIRMWARE_CHECK_FAILED", output: error }]);
    stop();
  });

  it("reports a stopped device action as a failed check", async () => {
    const fake = createFake();
    const { received, stop } = start(fake);

    fake.lastExecution().stop();
    await settle();

    expect(received).toEqual([
      { type: "FIRMWARE_CHECK_FAILED", output: expect.any(DeviceActionStoppedError) },
    ]);
    stop();
  });

  it("retries an unreachable catalogue until it answers", async () => {
    const fake = createFake();
    const { received, stop } = start(fake);

    fail(fake, catalogueUnreachable);
    await settle();
    complete(fake, []);
    await settle();

    expect(fake.executions).toHaveLength(2);
    expect(received).toEqual([{ type: "FIRMWARE_UP_TO_DATE" }]);
    stop();
  });

  it("fails only once the retries are exhausted", async () => {
    const fake = createFake();
    const { received, stop } = start(fake);

    for (let attempt = 0; attempt < 3; attempt++) {
      fail(fake, catalogueUnreachable);
      await settle();
    }

    expect(fake.executions).toHaveLength(3);
    expect(received).toEqual([{ type: "FIRMWARE_CHECK_FAILED", output: catalogueUnreachable }]);
    stop();
  });

  it("should report a lock when the device asks to be unlocked", async () => {
    const fake = createFake();
    const { received, stop } = start(fake);

    fake.lastExecution().pending({
      requiredUserInteraction: UserInteractionRequired.UnlockDevice,
    } as ResolveOsUpdatePathDAIntermediateValue);
    await settle();

    expect(received).toEqual([{ type: "LOCKED" }]);
    stop();
  });

  it("cancels the device action and unsubscribes when the actor stops", () => {
    const fake = createFake();
    const { stop } = start(fake);
    const execution = fake.lastExecution();

    expect(execution.watched).toBe(true);

    stop();

    expect(execution.watched).toBe(false);
    expect(execution.cancel).toHaveBeenCalledTimes(1);
  });

  it("reports nothing once the actor is stopped", async () => {
    const fake = createFake();
    const { received, stop } = start(fake);
    const execution = fake.lastExecution();

    stop();
    execution.complete([]);
    await settle();

    expect(received).toEqual([]);
  });
});

function update(version: string): AvailableFirmwareUpdate {
  return { finalFirmware: { version } } as unknown as AvailableFirmwareUpdate;
}

const availableUpdate = update("1.5.0");

function createFake(): FakeFirmwareCheckDmk {
  return createFakeDeviceActionDmk<
    ResolveOsUpdatePathDAOutput,
    ResolveOsUpdatePathDAError,
    ResolveOsUpdatePathDAIntermediateValue
  >();
}

function start(fake: FakeFirmwareCheckDmk) {
  return runActor<FirmwareCheckEvent>(firmwareCheck, {
    dmk: fake.dmk,
    sessionId: "session",
    retryPolicy: { ...createRetryPolicy(isCatalogueUnreachable), delaysMs: [0, 0] },
  });
}

function complete(fake: FakeFirmwareCheckDmk, osUpdates: ResolveOsUpdatePathDAOutput) {
  fake.lastExecution().complete(osUpdates);
}

function fail(fake: FakeFirmwareCheckDmk, error: ResolveOsUpdatePathDAError) {
  fake.lastExecution().fail(error);
}
