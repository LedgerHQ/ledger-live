import { mockAgentIntentIdentityRecord } from "./schema.mock";
import {
  isAgentIntentIdentityAction,
  redactAgentIntentIdentityAction,
  redactAgentIntentIdentityJson,
  redactAgentIntentIdentityState,
} from "./redaction";
import {
  AGENT_INTENT_IDENTITY_KEY,
  clearAgentIntentIdentityRecord,
  importAgentIntentIdentity,
  setAgentIntentIdentityRecord,
} from "./slice";

const complete = mockAgentIntentIdentityRecord();

describe("isAgentIntentIdentityAction", () => {
  it.each([
    importAgentIntentIdentity(undefined),
    setAgentIntentIdentityRecord({ environment: "production", record: complete }),
    clearAgentIntentIdentityRecord("production"),
  ])("should recognise the slice action %p", action => {
    expect(isAgentIntentIdentityAction(action)).toBe(true);
  });

  it.each([{ type: "agentIntentIdentityOther/set" }, { type: "trustchain/set" }, "type", null])(
    "should not recognise %p",
    action => {
      expect(isAgentIntentIdentityAction(action)).toBe(false);
    },
  );
});

describe("redactAgentIntentIdentityAction", () => {
  it("should hide the payload of an identity action and keep its type", () => {
    const action = setAgentIntentIdentityRecord({ environment: "production", record: complete });

    expect(redactAgentIntentIdentityAction(action)).toEqual({
      type: action.type,
      payload: "[redacted]",
    });
  });

  it("should hide the identity in an action carrying a copy of the state", () => {
    const action = {
      type: "COPY_STORE_REPLACE",
      payload: { accounts: [1], agentIntentIdentity: { records: { production: complete } } },
    };

    expect(redactAgentIntentIdentityAction(action)).toEqual({
      type: "COPY_STORE_REPLACE",
      payload: { accounts: [1], agentIntentIdentity: "[redacted]" },
    });
  });

  it("should not add a payload to an identity action without one", () => {
    const action = { type: `${AGENT_INTENT_IDENTITY_KEY}/reset` };

    expect(redactAgentIntentIdentityAction(action)).toBe(action);
  });

  it("should leave another action untouched", () => {
    const action = { type: "accounts/add", payload: { id: 1 } };

    expect(redactAgentIntentIdentityAction(action)).toBe(action);
  });
});

describe("redactAgentIntentIdentityState", () => {
  it("should hide the identity slice and keep the rest", () => {
    const state = { accounts: [1], agentIntentIdentity: { records: { production: complete } } };

    expect(redactAgentIntentIdentityState(state)).toEqual({
      accounts: [1],
      agentIntentIdentity: "[redacted]",
    });
  });

  it("should leave a state without the slice untouched", () => {
    const state = { accounts: [1] };

    expect(redactAgentIntentIdentityState(state)).toBe(state);
  });
});

describe("redactAgentIntentIdentityJson", () => {
  it("should redact the identity and keep every other key", () => {
    const stored = JSON.stringify({
      settings: { theme: "dark" },
      trustchain: { rootId: "root" },
      [AGENT_INTENT_IDENTITY_KEY]: { production: complete },
    });

    expect(JSON.parse(redactAgentIntentIdentityJson(stored))).toEqual({
      settings: { theme: "dark" },
      trustchain: { rootId: "root" },
      [AGENT_INTENT_IDENTITY_KEY]: "[redacted]",
    });
  });
});
