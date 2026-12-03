import { createSelector, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { parsePersistedIdentityRecords } from "./slice.internals";
import type {
  AgentIntentEnvironment,
  AgentIntentIdentityRecord,
  AgentIntentIdentityState,
} from "./types";

export const agentIntentIdentityInitialState: AgentIntentIdentityState = {
  isHydrated: false,
  records: {},
  corrupt: {},
  preserved: {},
};

export const agentIntentIdentitySlice = createSlice({
  name: "agentIntentIdentity",
  initialState: agentIntentIdentityInitialState,
  reducers: {
    importAgentIntentIdentity: (state, action: PayloadAction<unknown>) => {
      // Ignored once hydrated: a read that resolves after a save must not undo it.
      const payloadIsLockedCiphertext = typeof action.payload === "string";
      if (state.isHydrated || payloadIsLockedCiphertext) return;
      const { records, corrupt, preserved } = parsePersistedIdentityRecords(action.payload);
      state.isHydrated = true;
      state.records = records;
      state.corrupt = corrupt;
      state.preserved = preserved;
    },
    setAgentIntentIdentityRecord: (
      state,
      action: PayloadAction<{
        environment: AgentIntentEnvironment;
        record: AgentIntentIdentityRecord;
      }>,
    ) => {
      if (!state.isHydrated) return;
      const { environment, record } = action.payload;
      state.records[environment] = record;
      delete state.corrupt[environment];
      delete state.preserved[environment];
    },
    clearAgentIntentIdentityRecord: (state, action: PayloadAction<AgentIntentEnvironment>) => {
      if (!state.isHydrated) return;
      delete state.records[action.payload];
      delete state.corrupt[action.payload];
      delete state.preserved[action.payload];
    },
  },
  selectors: {
    selectIsAgentIntentIdentityHydrated: state => state.isHydrated,
    selectAgentIntentIdentityRecord: (state, environment: AgentIntentEnvironment) =>
      state.records[environment],
    selectIsAgentIntentIdentityCorrupt: (state, environment: AgentIntentEnvironment) =>
      state.corrupt[environment] === true,
    /** What the app persists: undefined until the slice is hydrated, so no write covers an unread record. */
    selectPersistedAgentIntentIdentity: createSelector(
      [
        (state: AgentIntentIdentityState) => state.isHydrated,
        (state: AgentIntentIdentityState) => state.preserved,
        (state: AgentIntentIdentityState) => state.records,
      ],
      (isHydrated, preserved, records) => (isHydrated ? { ...preserved, ...records } : undefined),
    ),
  },
});

/** The root state key the app mounts the reducer under; the slice's action types start with it. */
export const AGENT_INTENT_IDENTITY_KEY = agentIntentIdentitySlice.name;

export const {
  importAgentIntentIdentity,
  setAgentIntentIdentityRecord,
  clearAgentIntentIdentityRecord,
} = agentIntentIdentitySlice.actions;

export const {
  selectIsAgentIntentIdentityHydrated,
  selectAgentIntentIdentityRecord,
  selectIsAgentIntentIdentityCorrupt,
  selectPersistedAgentIntentIdentity,
} = agentIntentIdentitySlice.selectors;

export default agentIntentIdentitySlice.reducer;
