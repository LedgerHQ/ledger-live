import reducer, { importAgentIntentIdentity, selectPersistedAgentIntentIdentity } from "./slice";
import { mockAgentIntentIdentityState } from "./slice.mock";

describe("mockAgentIntentIdentityState", () => {
  it("should be a hydrated state the reducer keeps as it is", () => {
    const state = mockAgentIntentIdentityState();

    expect(reducer(state, importAgentIntentIdentity({}))).toBe(state);
    expect(selectPersistedAgentIntentIdentity({ agentIntentIdentity: state })).toEqual(
      state.records,
    );
  });
});
