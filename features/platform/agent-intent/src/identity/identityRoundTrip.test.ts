import { mockApp18Trustchain } from "@domain/entity-agent-intent-identity/schema.mock";
import { IdentityStoreConflictError, IdentityStoreLockedError } from "../errors";
import {
  buildCredentials,
  buildMember,
  buildStream,
  createDependencies,
  createIdentityReduxStore,
  GENERATED_PUBKEY,
  OTHER_PUBKEY,
} from "../__tests__/identityTestKit";
import {
  importAgentIntentIdentity,
  selectPersistedAgentIntentIdentity,
} from "@domain/entity-agent-intent-identity";
import { completeApp18Identity } from "./completeApp18Identity";
import { createIdentityStore } from "./createIdentityStore";
import { resolveApp18Identity } from "./resolveApp18Identity";

function startApp(persisted?: unknown) {
  const reduxStore = createIdentityReduxStore();
  reduxStore.dispatch(importAgentIntentIdentity(persisted));
  const { trustchain } = createDependencies();
  trustchain.getApplicationStream.mockResolvedValue(
    buildStream([buildMember({ id: GENERATED_PUBKEY })]),
  );
  return {
    trustchain,
    dependencies: { store: createIdentityStore(reduxStore, "production"), trustchain },
    persist: (): unknown =>
      JSON.parse(JSON.stringify(selectPersistedAgentIntentIdentity(reduxStore.getState()) ?? null)),
  };
}

function deviceStepOf(resolved: Awaited<ReturnType<typeof resolveApp18Identity>>) {
  if (resolved.type !== "device-step") throw new Error("expected the device step");
  return resolved;
}

describe("the App-18 identity over the slice", () => {
  it("should keep the identity across a restart", async () => {
    const first = startApp();
    const deviceStep = deviceStepOf(await resolveApp18Identity(first.dependencies));
    const { memberCredentials } = deviceStep;
    await completeApp18Identity(first.dependencies, {
      deviceStep,
      result: { trustchain: mockApp18Trustchain() },
    });

    const second = startApp(first.persist());
    const restarted = await resolveApp18Identity(second.dependencies);

    expect(restarted).toMatchObject({ type: "ready", identity: { memberCredentials } });
    expect(second.trustchain.initMemberCredentials).not.toHaveBeenCalled();
  });

  it("should resume with the pending credentials after a restart", async () => {
    const first = startApp();
    const { memberCredentials } = deviceStepOf(await resolveApp18Identity(first.dependencies));

    const second = startApp(first.persist());

    await expect(resolveApp18Identity(second.dependencies)).resolves.toEqual({
      type: "device-step",
      memberCredentials,
    });
    expect(second.trustchain.initMemberCredentials).not.toHaveBeenCalled();
  });

  it("should not generate credentials while the persisted value was not read", async () => {
    const { trustchain } = createDependencies();
    const unreadStore = createIdentityStore(createIdentityReduxStore(), "production");

    await expect(resolveApp18Identity({ store: unreadStore, trustchain })).rejects.toBeInstanceOf(
      IdentityStoreLockedError,
    );

    expect(trustchain.initMemberCredentials).not.toHaveBeenCalled();
  });

  it("should replace a corrupt record with new pending credentials and keep an unknown environment", async () => {
    const app = startApp({ production: { trustchain: null }, devnet: "future" });

    const { memberCredentials } = deviceStepOf(await resolveApp18Identity(app.dependencies));

    expect(app.persist()).toEqual({
      devnet: "future",
      production: { memberCredentials, trustchain: null },
    });
  });

  it("should keep the first credentials when two resolves run at once", async () => {
    const app = startApp();
    const second = buildCredentials({ pubkey: OTHER_PUBKEY });
    app.trustchain.initMemberCredentials.mockResolvedValueOnce(
      buildCredentials({ pubkey: GENERATED_PUBKEY }),
    );
    app.trustchain.initMemberCredentials.mockResolvedValueOnce(second);

    const [first, concurrent] = await Promise.allSettled([
      resolveApp18Identity(app.dependencies),
      resolveApp18Identity(app.dependencies),
    ]);

    expect(first).toMatchObject({ status: "fulfilled", value: { type: "device-step" } });
    expect(concurrent).toMatchObject({ status: "rejected" });
    expect((concurrent as PromiseRejectedResult).reason).toBeInstanceOf(IdentityStoreConflictError);
    expect(app.persist()).toEqual({
      production: {
        memberCredentials: buildCredentials({ pubkey: GENERATED_PUBKEY }),
        trustchain: null,
      },
    });
  });
});
