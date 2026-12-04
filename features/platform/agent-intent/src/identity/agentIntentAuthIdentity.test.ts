import {
  importAgentIntentIdentity,
  setAgentIntentIdentityRecord,
} from "@domain/entity-agent-intent-identity";
import { mockApp18Identity } from "@domain/entity-agent-intent-identity/schema.mock";
import { buildCredentials, createIdentityReduxStore } from "../__tests__/identityTestKit";
import { selectAgentIntentAuthIdentity } from "./agentIntentAuthIdentity";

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
