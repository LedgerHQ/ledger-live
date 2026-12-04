import {
  importAgentIntentIdentity,
  setAgentIntentIdentityRecord,
} from "@domain/entity-agent-intent-identity";
import { mockApp18Identity } from "@domain/entity-agent-intent-identity/schema.mock";
import { buildCredentials, createIdentityReduxStore } from "../__tests__/identityTestKit";
import {
  agentIntentAuthIdentityKey,
  selectAgentIntentAuthIdentity,
} from "./agentIntentAuthIdentity";

function hydratedStore() {
  const store = createIdentityReduxStore();
  store.dispatch(importAgentIntentIdentity(undefined));
  return store;
}

describe("selectAgentIntentAuthIdentity", () => {
  it("should return the identity of the environment once the device step completed", () => {
    const store = hydratedStore();
    const identity = mockApp18Identity();
    store.dispatch(setAgentIntentIdentityRecord({ environment: "staging", record: identity }));

    expect(selectAgentIntentAuthIdentity(store.getState(), "staging")).toEqual(identity);
    expect(selectAgentIntentAuthIdentity(store.getState(), "production")).toBeUndefined();
  });

  it("should return undefined while the credentials are pending", () => {
    const store = hydratedStore();
    store.dispatch(
      setAgentIntentIdentityRecord({
        environment: "production",
        record: { memberCredentials: buildCredentials(), trustchain: null },
      }),
    );

    expect(selectAgentIntentAuthIdentity(store.getState(), "production")).toBeUndefined();
  });

  it("should return undefined before the store is hydrated", () => {
    expect(
      selectAgentIntentAuthIdentity(createIdentityReduxStore().getState(), "production"),
    ).toBeUndefined();
  });
});

describe("agentIntentAuthIdentityKey", () => {
  it("should change with the trustchain or the member key, and be undefined without an identity", () => {
    const store = hydratedStore();
    const identity = mockApp18Identity();
    expect(agentIntentAuthIdentityKey(store.getState(), "production")).toBeUndefined();

    store.dispatch(setAgentIntentIdentityRecord({ environment: "production", record: identity }));
    const first = agentIntentAuthIdentityKey(store.getState(), "production");
    store.dispatch(
      setAgentIntentIdentityRecord({
        environment: "production",
        record: { ...identity, trustchain: { ...identity.trustchain, rootId: "other-root" } },
      }),
    );
    const otherRoot = agentIntentAuthIdentityKey(store.getState(), "production");
    store.dispatch(
      setAgentIntentIdentityRecord({
        environment: "production",
        record: {
          ...identity,
          memberCredentials: buildCredentials({ pubkey: "02" + "ab".repeat(32) }),
        },
      }),
    );
    const otherMember = agentIntentAuthIdentityKey(store.getState(), "production");

    expect(new Set([first, otherRoot, otherMember]).size).toBe(3);
  });
});
