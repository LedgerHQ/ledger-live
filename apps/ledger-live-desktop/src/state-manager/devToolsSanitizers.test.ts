import {
  AGENT_INTENT_IDENTITY_KEY,
  setAgentIntentIdentityRecord,
} from "@domain/entity-agent-intent-identity";
import { mockAgentIntentIdentityRecord } from "@domain/entity-agent-intent-identity/schema.mock";
import { mockAgentIntentIdentityState } from "@domain/entity-agent-intent-identity/slice.mock";
import { sanitizeDevToolsAction, sanitizeDevToolsState } from "./devToolsSanitizers";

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
      type: "COPY_STORE_REPLACE",
      payload: { settings: {}, [AGENT_INTENT_IDENTITY_KEY]: mockAgentIntentIdentityState() },
    };

    expect(sanitizeDevToolsAction(action)).toEqual({
      type: "COPY_STORE_REPLACE",
      payload: { settings: {}, [AGENT_INTENT_IDENTITY_KEY]: "[redacted]" },
    });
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
});
