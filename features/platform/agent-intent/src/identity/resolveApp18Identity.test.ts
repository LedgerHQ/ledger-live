import {
  mockApp18Identity,
  mockApp18Trustchain,
} from "@domain/entity-agent-intent-identity/schema.mock";
import {
  App18IdentityCleanupError,
  App18IdentityRestoreError,
  App18IdentityStaleError,
  App18MemberMissingError,
  App18MemberPermissionsError,
  App18StreamMissingError,
  IdentityStoreCorruptError,
  IdentityStoreLockedError,
} from "../errors";
import {
  buildCredentials,
  buildMember,
  buildStream,
  createDependencies,
  GENERATED_PUBKEY,
  namedError,
  OTHER_PUBKEY,
} from "../__tests__/identityTestKit";
import { resolveApp18Identity, restoreApp18Identity } from "./resolveApp18Identity";

type Harness = ReturnType<typeof createDependencies>;

function expectStoreUntouched({ store }: Harness) {
  expect(store.savePending).not.toHaveBeenCalled();
  expect(store.saveComplete).not.toHaveBeenCalled();
  expect(store.clear).not.toHaveBeenCalled();
}

function withStored(harness: Harness, identity = mockApp18Identity()) {
  harness.store.load.mockResolvedValue({ status: "unverified", identity });
  return identity;
}

const generated = buildCredentials({ pubkey: GENERATED_PUBKEY });

function restoreErrorCause(harness: Harness): Promise<unknown> {
  return resolveApp18Identity(harness.dependencies).then(
    () => undefined,
    (error: unknown) => {
      expect(error).toBeInstanceOf(App18IdentityRestoreError);
      return (error as Error).cause;
    },
  );
}

describe("resolveApp18Identity", () => {
  describe("without a stored identity", () => {
    it("should generate credentials and save them as pending when nothing is stored", async () => {
      const harness = createDependencies();

      const resolved = await resolveApp18Identity(harness.dependencies);

      expect(resolved).toEqual({ type: "device-step", memberCredentials: generated });
      expect(harness.store.savePending).toHaveBeenCalledTimes(1);
      expect(harness.store.savePending).toHaveBeenCalledWith(generated);
    });

    it("should reuse pending credentials whatever the Ledger Sync trustchain and carry its root to the device step", async () => {
      const harness = createDependencies();
      const memberCredentials = buildCredentials({ pubkey: OTHER_PUBKEY });
      harness.store.load.mockResolvedValue({ status: "pending", memberCredentials });

      const resolved = await resolveApp18Identity(harness.dependencies, {
        ledgerSyncRootId: "other",
      });

      expect(resolved).toEqual({
        type: "device-step",
        memberCredentials,
        ledgerSyncRootId: "other",
      });
      expect(harness.trustchain.initMemberCredentials).not.toHaveBeenCalled();
      expectStoreUntouched(harness);
    });

    it("should clear a corrupt record, generate credentials and say so", async () => {
      const harness = createDependencies();
      harness.store.load.mockRejectedValue(new IdentityStoreCorruptError());

      const resolved = await resolveApp18Identity(harness.dependencies);

      expect(harness.store.clear).toHaveBeenCalledTimes(1);
      expect(harness.store.clear).toHaveBeenCalledWith("corrupt");
      expect(resolved).toEqual({
        type: "device-step",
        memberCredentials: generated,
        discarded: "corrupt",
      });
    });

    it("should recognise a corrupt record by the name of the error, as one that crossed an IPC", async () => {
      const harness = createDependencies();
      harness.store.load.mockRejectedValue(namedError("IdentityStoreCorruptError"));

      await expect(resolveApp18Identity(harness.dependencies)).resolves.toMatchObject({
        discarded: "corrupt",
      });
    });

    it("should keep both causes when the corrupt record cannot be cleared", async () => {
      const harness = createDependencies();
      const corrupt = new IdentityStoreCorruptError();
      const cleanup = new Error("disk full");
      harness.store.load.mockRejectedValue(corrupt);
      harness.store.clear.mockRejectedValue(cleanup);

      const error = await resolveApp18Identity(harness.dependencies).catch((e: unknown) => e);

      expect(error).toBeInstanceOf(App18IdentityCleanupError);
      expect((error as App18IdentityCleanupError).cause).toBe(corrupt);
      expect((error as App18IdentityCleanupError).cleanupCause).toBe(cleanup);
      expect(harness.trustchain.initMemberCredentials).not.toHaveBeenCalled();
    });

    it("should reject without generating credentials when the store is locked", async () => {
      const harness = createDependencies();
      harness.store.load.mockRejectedValue(new IdentityStoreLockedError());

      await expect(resolveApp18Identity(harness.dependencies)).rejects.toBeInstanceOf(
        IdentityStoreLockedError,
      );

      expect(harness.trustchain.initMemberCredentials).not.toHaveBeenCalled();
      expectStoreUntouched(harness);
    });

    it("should rethrow an unknown store error without touching the store", async () => {
      const harness = createDependencies();
      const failure = new Error("disk failure");
      harness.store.load.mockRejectedValue(failure);

      await expect(resolveApp18Identity(harness.dependencies)).rejects.toBe(failure);

      expectStoreUntouched(harness);
    });
  });

  describe("with a stored identity", () => {
    it("should be ready without writing when the restored identity is unchanged", async () => {
      const harness = createDependencies();
      const identity = withStored(harness);

      const resolved = await resolveApp18Identity(harness.dependencies);

      expect(resolved).toEqual({ type: "ready", identity });
      expectStoreUntouched(harness);
      expect(harness.trustchain.initMemberCredentials).not.toHaveBeenCalled();
    });

    it.each([
      ["application path", { applicationPath: "m/0'/18'/1'" }],
      ["encryption key", { walletSyncEncryptionKey: "rotated" }],
      ["root", { rootId: "re-created" }],
    ])("should save the identity when the restored %s changed", async (_label, change) => {
      const harness = createDependencies();
      const identity = withStored(harness);
      const restored = mockApp18Trustchain(change);
      harness.trustchain.restoreTrustchain.mockResolvedValue(restored);

      const resolved = await resolveApp18Identity(harness.dependencies);

      const refreshed = { memberCredentials: identity.memberCredentials, trustchain: restored };
      expect(resolved).toEqual({ type: "ready", identity: refreshed });
      expect(harness.store.saveComplete).toHaveBeenCalledTimes(1);
      expect(harness.store.saveComplete).toHaveBeenCalledWith(refreshed);
    });

    it("should keep the stored trustchain's other fields when the restored path changed", async () => {
      const harness = createDependencies();
      const stored = mockApp18Identity();
      const withExtraField = { ...stored.trustchain, futureField: "kept" };
      withStored(harness, { ...stored, trustchain: withExtraField });
      const restored = mockApp18Trustchain({ applicationPath: "m/0'/18'/1'" });
      harness.trustchain.restoreTrustchain.mockResolvedValue(restored);

      const resolved = await resolveApp18Identity(harness.dependencies);

      const refreshed = {
        memberCredentials: stored.memberCredentials,
        trustchain: { ...restored, futureField: "kept" },
      };
      expect(resolved).toEqual({ type: "ready", identity: refreshed });
      expect(harness.store.saveComplete).toHaveBeenCalledWith(refreshed);
    });

    it.each([
      ["a changed", mockApp18Trustchain({ applicationPath: "m/0'/18'/1'" })],
      ["an unchanged", mockApp18Trustchain()],
    ])(
      "should reject as stale without saving when the store changed while restoring %s trustchain",
      async (_label, restored) => {
        const harness = createDependencies();
        harness.store.load.mockResolvedValueOnce({
          status: "unverified",
          identity: mockApp18Identity(),
        });
        harness.store.load.mockResolvedValueOnce(undefined);
        harness.trustchain.restoreTrustchain.mockResolvedValue(restored);

        await expect(resolveApp18Identity(harness.dependencies)).rejects.toBeInstanceOf(
          App18IdentityStaleError,
        );

        expect(harness.store.saveComplete).not.toHaveBeenCalled();
      },
    );

    it("should check this member in the restored trustchain without the login's permission check", async () => {
      const harness = createDependencies();
      const identity = withStored(harness);
      const restored = mockApp18Trustchain({ applicationPath: "m/0'/18'/1'" });
      harness.trustchain.restoreTrustchain.mockResolvedValue(restored);

      await resolveApp18Identity(harness.dependencies);

      expect(harness.trustchain.getApplicationStream).toHaveBeenCalledTimes(1);
      expect(harness.trustchain.getApplicationStream).toHaveBeenCalledWith(
        restored,
        identity.memberCredentials,
        { ignorePermissionsChecks: true },
      );
    });

    it("should refuse a member without KEY_READER | KEY_CREATOR and touch nothing", async () => {
      const harness = createDependencies();
      withStored(harness);
      harness.trustchain.getApplicationStream.mockResolvedValue(
        buildStream([buildMember({ permissions: 0xffffffff })]),
      );

      await expect(resolveApp18Identity(harness.dependencies)).rejects.toBeInstanceOf(
        App18MemberPermissionsError,
      );

      expectStoreUntouched(harness);
    });

    it("should match the Ledger Sync trustchain on the root, ignoring case", async () => {
      const harness = createDependencies();
      withStored(
        harness,
        mockApp18Identity({ trustchain: mockApp18Trustchain({ rootId: "Root-1" }) }),
      );

      const resolved = await resolveApp18Identity(harness.dependencies, {
        ledgerSyncRootId: "root-1",
      });

      expect(resolved.type).toBe("ready");
      expect(harness.store.clear).not.toHaveBeenCalled();
    });

    it("should clear the identity of another seed, generate credentials and say so", async () => {
      const harness = createDependencies();
      const stored = mockApp18Identity();
      harness.store.load.mockResolvedValueOnce({ status: "unverified", identity: stored });

      const resolved = await resolveApp18Identity(harness.dependencies, {
        ledgerSyncRootId: "root-2",
      });

      expect(harness.store.clear).toHaveBeenCalledTimes(1);
      expect(harness.store.clear).toHaveBeenCalledWith(stored.memberCredentials);
      expect(harness.trustchain.restoreTrustchain).not.toHaveBeenCalled();
      expect(resolved).toEqual({
        type: "device-step",
        memberCredentials: generated,
        ledgerSyncRootId: "root-2",
        discarded: "other-seed",
      });
    });

    it("should not compare roots when the app does not know the Ledger Sync trustchain", async () => {
      const harness = createDependencies();
      withStored(harness);

      await expect(resolveApp18Identity(harness.dependencies)).resolves.toMatchObject({
        type: "ready",
      });
    });

    it.each([
      namedError("TrustchainEjected"),
      namedError("TrustchainNotAllowed"),
      new Error("You are not member of this trustchain"),
    ])(
      "should clear a removed member and ask for the device step with new credentials when restoring fails with %p",
      async failure => {
        const harness = createDependencies();
        const stored = withStored(harness);
        harness.trustchain.restoreTrustchain.mockRejectedValue(failure);

        const resolved = await resolveApp18Identity(harness.dependencies);

        expect(resolved).toEqual({
          type: "device-step",
          memberCredentials: generated,
          discarded: "removed",
        });
        expect(harness.store.clear).toHaveBeenCalledTimes(1);
        expect(harness.store.clear).toHaveBeenCalledWith(stored.memberCredentials);
        expect(harness.store.savePending).toHaveBeenCalledTimes(1);
        expect(harness.store.savePending).toHaveBeenCalledWith(generated);
      },
    );

    it("should clear the identity and ask for the device step with new credentials when the stream closed after the restore", async () => {
      const harness = createDependencies();
      withStored(harness);
      harness.trustchain.getApplicationStream.mockResolvedValue({ ...buildStream(), closed: true });

      const resolved = await resolveApp18Identity(harness.dependencies);

      expect(resolved).toEqual({
        type: "device-step",
        memberCredentials: generated,
        discarded: "removed",
      });
      expect(harness.store.clear).toHaveBeenCalledTimes(1);
      expect(harness.store.savePending).toHaveBeenCalledWith(generated);
    });

    it("should not go on when the removed member's record changed while restoring", async () => {
      const harness = createDependencies();
      withStored(harness);
      harness.trustchain.restoreTrustchain.mockRejectedValue(namedError("TrustchainEjected"));
      harness.store.clear.mockRejectedValue(new App18IdentityStaleError());

      await expect(resolveApp18Identity(harness.dependencies)).rejects.toBeInstanceOf(
        App18IdentityStaleError,
      );

      expect(harness.store.savePending).not.toHaveBeenCalled();
      expect(harness.trustchain.initMemberCredentials).not.toHaveBeenCalled();
    });

    describe("a restore that fails otherwise", () => {
      it("should throw a restore error and touch nothing on a network failure", async () => {
        const harness = createDependencies();
        withStored(harness);
        harness.trustchain.restoreTrustchain.mockRejectedValue(new Error("Network request failed"));

        await expect(restoreErrorCause(harness)).resolves.toBeInstanceOf(Error);
        expectStoreUntouched(harness);
      });

      it("should throw a restore error and touch nothing when the stream is missing", async () => {
        const harness = createDependencies();
        withStored(harness);
        harness.trustchain.getApplicationStream.mockResolvedValue(undefined);

        await expect(restoreErrorCause(harness)).resolves.toBeInstanceOf(App18StreamMissingError);
        expectStoreUntouched(harness);
      });

      it("should throw a restore error and touch nothing when this member is missing", async () => {
        const harness = createDependencies();
        withStored(harness);
        harness.trustchain.getApplicationStream.mockResolvedValue(
          buildStream([buildMember({ id: OTHER_PUBKEY })]),
        );

        await expect(restoreErrorCause(harness)).resolves.toBeInstanceOf(App18MemberMissingError);
        expectStoreUntouched(harness);
      });
    });
  });
});

describe("restoreApp18Identity", () => {
  it("should restore the stored identity without the device", async () => {
    const harness = createDependencies();
    const identity = withStored(harness);

    await expect(restoreApp18Identity(harness.dependencies)).resolves.toEqual(identity);
    expect(harness.trustchain.initMemberCredentials).not.toHaveBeenCalled();
    expectStoreUntouched(harness);
  });

  it("should give no identity and store nothing when the wallet has none yet", async () => {
    const harness = createDependencies();

    await expect(restoreApp18Identity(harness.dependencies)).resolves.toBeUndefined();
    expect(harness.trustchain.initMemberCredentials).not.toHaveBeenCalled();
    expectStoreUntouched(harness);
  });

  it("should keep pending credentials for the next device step", async () => {
    const harness = createDependencies();
    const memberCredentials = buildCredentials({ pubkey: OTHER_PUBKEY });
    harness.store.load.mockResolvedValue({ status: "pending", memberCredentials });

    await expect(restoreApp18Identity(harness.dependencies)).resolves.toBeUndefined();
    expectStoreUntouched(harness);
  });

  it("should clear the identity of another seed than the Ledger Sync one", async () => {
    const harness = createDependencies();
    const stored = withStored(harness);

    await expect(
      restoreApp18Identity(harness.dependencies, { ledgerSyncRootId: "root-2" }),
    ).resolves.toBeUndefined();
    expect(harness.store.clear).toHaveBeenCalledWith(stored.memberCredentials);
    expect(harness.trustchain.initMemberCredentials).not.toHaveBeenCalled();
  });
});
