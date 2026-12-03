import {
  AGENT_INTENT_IDENTITY_KEY,
  setAgentIntentIdentityRecord,
} from "@domain/entity-agent-intent-identity";
import { mockAgentIntentIdentityRecord } from "@domain/entity-agent-intent-identity/schema.mock";
import { mockAgentIntentIdentityState } from "@domain/entity-agent-intent-identity/slice.mock";
import { sanitizeDevToolsAction, sanitizeDevToolsState } from "./devToolsSanitizers";

const SECRET = "secret-value";

describe("sanitizeDevToolsAction", () => {
  it("should hide the payload of an Agent Intent identity action", () => {
    const action = setAgentIntentIdentityRecord({
      environment: "production",
      record: mockAgentIntentIdentityRecord(),
    });

    expect(sanitizeDevToolsAction(action)).toEqual({ type: action.type, payload: "[redacted]" });
  });

  it("should hide the identity in an action that carries a copy of the state", () => {
    const action = {
      type: "relay/stateCopy",
      payload: { settings: {}, [AGENT_INTENT_IDENTITY_KEY]: mockAgentIntentIdentityState() },
    };

    expect(sanitizeDevToolsAction(action)).toEqual({
      type: "relay/stateCopy",
      payload: { settings: {}, [AGENT_INTENT_IDENTITY_KEY]: "[redacted]" },
    });
  });

  it("should hide the arguments of a Card API action", () => {
    const action = {
      type: "cardApi/executeMutation/pending",
      meta: { arg: { originalArgs: { code: SECRET } } },
    };

    expect(JSON.stringify(sanitizeDevToolsAction(action))).not.toContain(SECRET);
  });

  it("should leave another action untouched", () => {
    const action = { type: "settings/set", payload: { theme: "dark" } };

    expect(sanitizeDevToolsAction(action)).toBe(action);
  });
});

describe("sanitizeDevToolsState", () => {
  it("should hide the Agent Intent identity and keep the rest", () => {
    const state = { settings: {}, [AGENT_INTENT_IDENTITY_KEY]: mockAgentIntentIdentityState() };

    expect(sanitizeDevToolsState(state)).toEqual({
      settings: {},
      [AGENT_INTENT_IDENTITY_KEY]: "[redacted]",
    });
  });

  it("should hide the Card API secrets", () => {
    const state = {
      cardApi: {
        mutations: {
          grant: { endpointName: "exchangeAuthorizationCode", originalArgs: { code: SECRET } },
        },
      },
    };

    expect(JSON.stringify(sanitizeDevToolsState(state))).not.toContain(SECRET);
  });
});
