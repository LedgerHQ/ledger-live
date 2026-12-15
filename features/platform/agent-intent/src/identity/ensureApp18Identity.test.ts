import { mockApp18Identity } from "@domain/entity-agent-intent-identity/schema.mock";
import type { MemberCredentials, Trustchain } from "@ledgerhq/ledger-key-ring-protocol/types";
import { App18IdentitySeedMismatchError, IdentityStoreWriteError } from "../errors";
import {
  buildCredentials,
  buildMember,
  buildStream,
  createDependencies,
  GENERATED_PUBKEY,
} from "../__tests__/identityTestKit";
import type { App18DeviceStep } from "./resolveApp18Identity";
import { ensureApp18Identity, persistedHoldingPending } from "./ensureApp18Identity";

const TRUSTCHAIN: Trustchain = {
  rootId: "root",
  applicationPath: "m/0'/18'/0'",
  walletSyncEncryptionKey: "key",
};

const generated = buildCredentials({ pubkey: GENERATED_PUBKEY });

function createHarness() {
  const harness = createDependencies();
  // Like the store: what was saved as pending loads back as pending.
  harness.store.savePending.mockImplementation(async memberCredentials => {
    harness.store.load.mockResolvedValue({ status: "pending", memberCredentials });
  });
  harness.trustchain.getApplicationStream.mockImplementation(async (_trustchain, credentials) =>
    buildStream([buildMember({ id: credentials.pubkey })]),
  );
  const persist = jest.fn<Promise<void>, [MemberCredentials]>().mockResolvedValue(undefined);
  const runDeviceStep = jest
    .fn<Promise<{ trustchain: Trustchain }>, [App18DeviceStep]>()
    .mockResolvedValue({ trustchain: TRUSTCHAIN });
  return {
    ...harness,
    persist,
    runDeviceStep,
    dependencies: { ...harness.dependencies, persist, runDeviceStep },
  };
}

describe("ensureApp18Identity", () => {
  it("should store the identity the device step created", async () => {
    const harness = createHarness();

    const identity = await ensureApp18Identity(harness.dependencies, { ledgerSyncRootId: "root" });

    expect(identity).toEqual({ memberCredentials: generated, trustchain: TRUSTCHAIN });
    expect(harness.runDeviceStep).toHaveBeenCalledWith({
      type: "device-step",
      memberCredentials: generated,
      ledgerSyncRootId: "root",
    });
    expect(harness.store.saveComplete).toHaveBeenCalledWith(identity);
  });

  it("should write the pending credentials to disk before the device step", async () => {
    const harness = createHarness();
    const order: string[] = [];
    const savePending = harness.store.savePending.getMockImplementation();
    harness.store.savePending.mockImplementation(async memberCredentials => {
      order.push("save pending");
      await savePending?.(memberCredentials);
    });
    harness.persist.mockImplementation(async () => void order.push("persist"));
    harness.runDeviceStep.mockImplementation(async () => {
      order.push("device step");
      return { trustchain: TRUSTCHAIN };
    });

    await ensureApp18Identity(harness.dependencies);

    expect(order).toEqual(["save pending", "persist", "device step"]);
    expect(harness.persist).toHaveBeenCalledWith(generated);
  });

  it("should run the device step for credentials already pending", async () => {
    const harness = createHarness();
    const pending = buildCredentials();
    harness.store.load.mockResolvedValue({ status: "pending", memberCredentials: pending });

    await ensureApp18Identity(harness.dependencies);

    expect(harness.persist).toHaveBeenCalledTimes(1);
    expect(harness.runDeviceStep).toHaveBeenCalledWith({
      type: "device-step",
      memberCredentials: pending,
    });
    expect(harness.store.savePending).not.toHaveBeenCalled();
  });

  it("should return a stored identity without writing to disk or a device step", async () => {
    const harness = createHarness();
    const stored = mockApp18Identity();
    harness.store.load.mockResolvedValue({ status: "unverified", identity: stored });

    await expect(ensureApp18Identity(harness.dependencies)).resolves.toEqual(stored);

    expect(harness.persist).not.toHaveBeenCalled();
    expect(harness.runDeviceStep).not.toHaveBeenCalled();
  });

  it("should not start the device step when the write to disk fails", async () => {
    const harness = createHarness();
    const failure = new Error("disk full");
    harness.persist.mockRejectedValue(failure);

    await expect(ensureApp18Identity(harness.dependencies)).rejects.toBe(failure);

    expect(harness.runDeviceStep).not.toHaveBeenCalled();
  });

  it("should keep the pending credentials when the device step fails", async () => {
    const harness = createHarness();
    const failure = new Error("refused");
    harness.runDeviceStep.mockRejectedValue(failure);

    await expect(ensureApp18Identity(harness.dependencies)).rejects.toBe(failure);

    expect(harness.store.clear).not.toHaveBeenCalled();
    expect(harness.store.saveComplete).not.toHaveBeenCalled();
  });

  it("should reject a trustchain of another seed than Ledger Sync's", async () => {
    const harness = createHarness();

    await expect(
      ensureApp18Identity(harness.dependencies, { ledgerSyncRootId: "other-root" }),
    ).rejects.toBeInstanceOf(App18IdentitySeedMismatchError);

    expect(harness.store.clear).toHaveBeenCalledTimes(1);
  });
});

describe("persistedHoldingPending", () => {
  const pending = { memberCredentials: generated, trustchain: null };

  it("should pass on a value that holds the pending credentials", () => {
    const persisted = { production: pending };

    expect(persistedHoldingPending(persisted, "production", generated)).toBe(persisted);
  });

  it.each([
    ["no value", undefined],
    ["another environment's record", { staging: pending }],
    ["other credentials", { production: { ...pending, memberCredentials: buildCredentials() } }],
    ["a complete identity", { production: { ...pending, trustchain: TRUSTCHAIN } }],
  ])("should refuse %s", (_label, persisted) => {
    expect(() => persistedHoldingPending(persisted, "production", generated)).toThrow(
      IdentityStoreWriteError,
    );
  });
});
