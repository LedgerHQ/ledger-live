import { mockApp18Trustchain } from "@domain/entity-agent-intent-identity/schema.mock";
import type {
  GetOrCreateTrustchainCallbacks,
  Trustchain,
  TrustchainSDK,
} from "@ledgerhq/ledger-key-ring-protocol/types";
import { buildCredentials } from "../__tests__/identityTestKit";
import { withApp18MemberPermissions } from "./withApp18MemberPermissions";

class FakeSdk {
  calls = 0;
  readonly getOrCreateTrustchain = jest.fn<
    ReturnType<TrustchainSDK["getOrCreateTrustchain"]>,
    Parameters<TrustchainSDK["getOrCreateTrustchain"]>
  >(async () => ({ type: "created" as never, trustchain: mockApp18Trustchain() }));

  #privateCalls = 0;

  async restoreTrustchain(trustchain: Trustchain): Promise<Trustchain> {
    this.calls += 1;
    return trustchain;
  }

  async countPrivately(): Promise<number> {
    this.#privateCalls += 1;
    return this.#privateCalls;
  }
}

describe("withApp18MemberPermissions", () => {
  const memberCredentials = buildCredentials();

  it("should add the App-18 member permissions to the callbacks", async () => {
    const sdk = new FakeSdk();

    await withApp18MemberPermissions(sdk).getOrCreateTrustchain("device", memberCredentials, {});

    expect(sdk.getOrCreateTrustchain).toHaveBeenCalledTimes(1);
    expect(sdk.getOrCreateTrustchain).toHaveBeenCalledWith(
      "device",
      memberCredentials,
      {
        softwareMemberPermissions: 0x03,
      },
      undefined,
      undefined,
    );
  });

  it("should keep the callbacks the caller passes", async () => {
    const sdk = new FakeSdk();
    const onInitialResponse = jest.fn();
    const onStartRequestUserInteraction = jest.fn();

    await withApp18MemberPermissions(sdk).getOrCreateTrustchain("device", memberCredentials, {
      onInitialResponse,
      onStartRequestUserInteraction,
    });

    expect(sdk.getOrCreateTrustchain).toHaveBeenCalledTimes(1);
    expect(sdk.getOrCreateTrustchain).toHaveBeenCalledWith(
      "device",
      memberCredentials,
      {
        onInitialResponse,
        onStartRequestUserInteraction,
        softwareMemberPermissions: 0x03,
      },
      undefined,
      undefined,
    );
  });

  it("should add the permissions when the caller passes no callbacks", async () => {
    const sdk = new FakeSdk();

    await withApp18MemberPermissions(sdk).getOrCreateTrustchain("device", memberCredentials);

    expect(sdk.getOrCreateTrustchain).toHaveBeenCalledTimes(1);
    expect(sdk.getOrCreateTrustchain).toHaveBeenCalledWith(
      "device",
      memberCredentials,
      {
        softwareMemberPermissions: 0x03,
      },
      undefined,
      undefined,
    );
  });

  it("should override permissions the caller passes", async () => {
    const sdk = new FakeSdk();
    const callbacks: GetOrCreateTrustchainCallbacks = {};
    Object.assign(callbacks, { softwareMemberPermissions: 0xffffffff });

    await withApp18MemberPermissions(sdk).getOrCreateTrustchain(
      "device",
      memberCredentials,
      callbacks,
    );

    expect(sdk.getOrCreateTrustchain).toHaveBeenCalledTimes(1);
    expect(sdk.getOrCreateTrustchain).toHaveBeenCalledWith(
      "device",
      memberCredentials,
      {
        softwareMemberPermissions: 0x03,
      },
      undefined,
      undefined,
    );
  });

  it("should not change the callbacks object of the caller", async () => {
    const callbacks: GetOrCreateTrustchainCallbacks = {};

    await withApp18MemberPermissions(new FakeSdk()).getOrCreateTrustchain(
      "device",
      memberCredentials,
      callbacks,
    );

    expect(callbacks).toEqual({});
  });

  it("should forward the device, credentials, topic and current trustchain unchanged", async () => {
    const sdk = new FakeSdk();
    const topic = new Uint8Array([1, 2]);
    const currentTrustchain = mockApp18Trustchain({ rootId: "current" });

    await withApp18MemberPermissions(sdk).getOrCreateTrustchain(
      "device-7",
      memberCredentials,
      undefined,
      topic,
      currentTrustchain,
    );

    const [deviceId, credentials, , forwardedTopic, forwardedTrustchain] =
      sdk.getOrCreateTrustchain.mock.calls[0] ?? [];
    expect(deviceId).toBe("device-7");
    expect(credentials).toBe(memberCredentials);
    expect(forwardedTopic).toBe(topic);
    expect(forwardedTrustchain).toBe(currentTrustchain);
  });

  it("should return what the SDK returns", async () => {
    const sdk = new FakeSdk();
    const result = { type: "restored" as never, trustchain: mockApp18Trustchain({ rootId: "r" }) };
    sdk.getOrCreateTrustchain.mockResolvedValue(result);

    await expect(
      withApp18MemberPermissions(sdk).getOrCreateTrustchain("device", memberCredentials),
    ).resolves.toBe(result);
  });

  it("should propagate a failure of the SDK", async () => {
    const sdk = new FakeSdk();
    const failure = new Error("TrustchainAlreadyInitialized");
    sdk.getOrCreateTrustchain.mockRejectedValue(failure);

    await expect(
      withApp18MemberPermissions(sdk).getOrCreateTrustchain("device", memberCredentials),
    ).rejects.toBe(failure);
  });

  it("should run the other methods on the wrapped SDK so they share its state", async () => {
    const sdk = new FakeSdk();
    const wrapped = withApp18MemberPermissions(sdk);

    await wrapped.restoreTrustchain(mockApp18Trustchain());

    expect(sdk.calls).toBe(1);
  });

  it("should run the other methods with the wrapped SDK as this, so private fields still work", async () => {
    const wrapped = withApp18MemberPermissions(new FakeSdk());

    await expect(wrapped.countPrivately()).resolves.toBe(1);
    await expect(wrapped.countPrivately()).resolves.toBe(2);
  });

  it("should give the same method on every read", () => {
    const wrapped = withApp18MemberPermissions(new FakeSdk());

    expect(wrapped.restoreTrustchain).toBe(wrapped.restoreTrustchain);
  });

  it("should give a field that is not a method as it is", () => {
    const sdk = new FakeSdk();
    sdk.calls = 7;

    expect(withApp18MemberPermissions(sdk).calls).toBe(7);
  });
});
