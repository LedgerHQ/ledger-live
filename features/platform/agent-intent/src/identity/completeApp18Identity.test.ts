import {
  mockApp18Identity,
  mockApp18Trustchain,
} from "@domain/entity-agent-intent-identity/schema.mock";
import {
  App18IdentitySeedMismatchError,
  App18IdentityStaleError,
  App18MemberMissingError,
  App18MemberPermissionsError,
  App18StreamClosedError,
  App18StreamMissingError,
  IdentityStoreLockedError,
} from "../errors";
import {
  buildCredentials,
  buildMember,
  buildStream,
  createDependencies,
  OTHER_PUBKEY,
} from "../__tests__/identityTestKit";
import { completeApp18Identity } from "./completeApp18Identity";

type Harness = ReturnType<typeof createDependencies>;

const memberCredentials = buildCredentials();
const input = { deviceStep: { memberCredentials }, result: { trustchain: mockApp18Trustchain() } };

function setup(): Harness {
  const harness = createDependencies();
  harness.store.load.mockResolvedValue({ status: "pending", memberCredentials });
  return harness;
}

function expectNothingWritten({ store }: Harness) {
  expect(store.saveComplete).not.toHaveBeenCalled();
  expect(store.clear).not.toHaveBeenCalled();
}

describe("completeApp18Identity", () => {
  it("should save and return the identity with the trustchain the SDK restored", async () => {
    const harness = setup();
    const restored = mockApp18Trustchain({ applicationPath: "m/0'/18'/1'" });
    harness.trustchain.restoreTrustchain.mockResolvedValue(restored);

    const identity = await completeApp18Identity(harness.dependencies, input);

    expect(identity).toEqual({ memberCredentials, trustchain: restored });
    expect(harness.store.saveComplete).toHaveBeenCalledTimes(1);
    expect(harness.store.saveComplete).toHaveBeenCalledWith(identity);
  });

  it("should restore the trustchain the device step returned", async () => {
    const harness = setup();
    const fromDevice = mockApp18Trustchain({ rootId: "from-device" });

    await completeApp18Identity(harness.dependencies, {
      deviceStep: { memberCredentials },
      result: { trustchain: fromDevice },
    });

    expect(harness.trustchain.restoreTrustchain).toHaveBeenCalledTimes(1);
    expect(harness.trustchain.restoreTrustchain).toHaveBeenCalledWith(
      fromDevice,
      memberCredentials,
    );
  });

  it("should find this member whatever the case of the ids", async () => {
    const harness = setup();
    harness.trustchain.getApplicationStream.mockResolvedValue(
      buildStream([buildMember({ id: memberCredentials.pubkey.toUpperCase() })]),
    );

    await expect(completeApp18Identity(harness.dependencies, input)).resolves.toMatchObject({
      memberCredentials,
    });
  });

  describe("the stored credentials", () => {
    it("should accept an identity already completed with the same credentials", async () => {
      const harness = setup();
      harness.store.load.mockResolvedValue({
        status: "unverified",
        identity: mockApp18Identity({ memberCredentials }),
      });

      await expect(completeApp18Identity(harness.dependencies, input)).resolves.toMatchObject({
        memberCredentials,
      });
    });

    it("should compare the public keys whatever their case", async () => {
      const harness = setup();
      harness.store.load.mockResolvedValue({
        status: "pending",
        memberCredentials: buildCredentials({ pubkey: memberCredentials.pubkey.toUpperCase() }),
      });

      await expect(completeApp18Identity(harness.dependencies, input)).resolves.toMatchObject({
        memberCredentials,
      });
    });

    it.each([
      ["nothing is stored", undefined],
      [
        "other pending credentials are stored",
        {
          status: "pending" as const,
          memberCredentials: buildCredentials({ pubkey: OTHER_PUBKEY }),
        },
      ],
      [
        "another member's identity is stored",
        {
          status: "unverified" as const,
          identity: mockApp18Identity({
            memberCredentials: buildCredentials({ pubkey: OTHER_PUBKEY }),
          }),
        },
      ],
    ])("should reject as stale and touch nothing when %s", async (_label, stored) => {
      const harness = setup();
      harness.store.load.mockResolvedValue(stored);

      await expect(completeApp18Identity(harness.dependencies, input)).rejects.toBeInstanceOf(
        App18IdentityStaleError,
      );

      expect(harness.trustchain.restoreTrustchain).not.toHaveBeenCalled();
      expectNothingWritten(harness);
    });

    it("should check the store again right before saving", async () => {
      const harness = setup();
      harness.store.load.mockResolvedValueOnce({ status: "pending", memberCredentials });
      harness.store.load.mockResolvedValueOnce(undefined);

      await expect(completeApp18Identity(harness.dependencies, input)).rejects.toBeInstanceOf(
        App18IdentityStaleError,
      );

      expectNothingWritten(harness);
    });

    it("should propagate a locked store", async () => {
      const harness = setup();
      harness.store.load.mockRejectedValue(new IdentityStoreLockedError());

      await expect(completeApp18Identity(harness.dependencies, input)).rejects.toBeInstanceOf(
        IdentityStoreLockedError,
      );
    });
  });

  describe("the Ledger Sync trustchain", () => {
    it("should save when the device joined the Ledger Sync trustchain, ignoring case", async () => {
      const harness = setup();

      await completeApp18Identity(harness.dependencies, {
        ...input,
        deviceStep: { memberCredentials, ledgerSyncRootId: "ROOT-1" },
      });

      expect(harness.store.saveComplete).toHaveBeenCalledTimes(1);
      expect(harness.store.saveComplete).toHaveBeenCalledWith({
        memberCredentials,
        trustchain: input.result.trustchain,
      });
    });

    it("should clear the credentials and refuse, without a restore, when the device joined another seed's trustchain", async () => {
      const harness = setup();
      harness.trustchain.restoreTrustchain.mockRejectedValue(new Error("Network request failed"));

      await expect(
        completeApp18Identity(harness.dependencies, {
          deviceStep: { memberCredentials, ledgerSyncRootId: "root-1" },
          result: { trustchain: mockApp18Trustchain({ rootId: "seed-b" }) },
        }),
      ).rejects.toBeInstanceOf(App18IdentitySeedMismatchError);

      expect(harness.store.clear).toHaveBeenCalledTimes(1);
      expect(harness.store.clear).toHaveBeenCalledWith(memberCredentials);
      expect(harness.store.saveComplete).not.toHaveBeenCalled();
      expect(harness.trustchain.restoreTrustchain).not.toHaveBeenCalled();
    });

    it("should not clear other credentials when the device joined another seed's trustchain", async () => {
      const harness = setup();
      harness.store.load.mockResolvedValue({
        status: "pending",
        memberCredentials: buildCredentials({ pubkey: OTHER_PUBKEY }),
      });

      await expect(
        completeApp18Identity(harness.dependencies, {
          deviceStep: { memberCredentials, ledgerSyncRootId: "root-1" },
          result: { trustchain: mockApp18Trustchain({ rootId: "seed-b" }) },
        }),
      ).rejects.toBeInstanceOf(App18IdentityStaleError);

      expectNothingWritten(harness);
    });
  });

  describe("a member with other permissions", () => {
    it.each([
      ["OWNER", 0xffffffff],
      ["KEY_READER only", 0x01],
      ["no permission", 0x00],
    ])(
      "should refuse a member with %s permissions and keep the credentials",
      async (_label, permissions) => {
        const harness = setup();
        harness.trustchain.getApplicationStream.mockResolvedValue(
          buildStream([buildMember({ permissions })]),
        );

        const error = await completeApp18Identity(harness.dependencies, input).catch(
          (e: unknown) => e,
        );

        expect(error).toBeInstanceOf(App18MemberPermissionsError);
        expect((error as App18MemberPermissionsError).permissions).toBe(permissions);
        expectNothingWritten(harness);
      },
    );
  });

  describe("a device step result that cannot be verified", () => {
    it("should throw and touch nothing when the application stream is missing", async () => {
      const harness = setup();
      harness.trustchain.getApplicationStream.mockResolvedValue(undefined);

      await expect(completeApp18Identity(harness.dependencies, input)).rejects.toBeInstanceOf(
        App18StreamMissingError,
      );

      expectNothingWritten(harness);
    });

    it("should throw and touch nothing when the application stream is closed", async () => {
      const harness = setup();
      harness.trustchain.getApplicationStream.mockResolvedValue({ ...buildStream(), closed: true });

      await expect(completeApp18Identity(harness.dependencies, input)).rejects.toBeInstanceOf(
        App18StreamClosedError,
      );

      expectNothingWritten(harness);
    });

    it("should throw and touch nothing when this member is not in the stream", async () => {
      const harness = setup();
      harness.trustchain.getApplicationStream.mockResolvedValue(
        buildStream([buildMember({ id: OTHER_PUBKEY })]),
      );

      await expect(completeApp18Identity(harness.dependencies, input)).rejects.toBeInstanceOf(
        App18MemberMissingError,
      );

      expectNothingWritten(harness);
    });

    it("should propagate a restore failure and keep the credentials", async () => {
      const harness = setup();
      const failure = new Error("TrustchainEjected");
      harness.trustchain.restoreTrustchain.mockRejectedValue(failure);

      await expect(completeApp18Identity(harness.dependencies, input)).rejects.toBe(failure);

      expectNothingWritten(harness);
    });
  });
});
