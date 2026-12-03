import {
  AGENT_INTENT_IDENTITY_KEY,
  AgentIntentIdentityRecordSchema,
  clearAgentIntentIdentityRecord,
  selectAgentIntentIdentityRecord,
  selectIsAgentIntentIdentityCorrupt,
  selectIsAgentIntentIdentityHydrated,
  setAgentIntentIdentityRecord,
  type AgentIntentEnvironment,
  type AgentIntentIdentityRecord,
  type AgentIntentIdentityState,
} from "@domain/entity-agent-intent-identity";
import type { UnknownAction } from "@reduxjs/toolkit";
import {
  IdentityStoreConflictError,
  IdentityStoreCorruptError,
  IdentityStoreInvalidRecordError,
  IdentityStoreLockedError,
} from "../errors";
import type { IdentityStorePort, RecoveredApp18Identity } from "../ports/identityStore";

export type IdentityStoreHost = {
  getState(): { readonly [AGENT_INTENT_IDENTITY_KEY]: AgentIntentIdentityState };
  dispatch(action: UnknownAction): unknown;
};

function rejectOnThrow<T>(run: () => T): Promise<T> {
  return new Promise<T>(resolve => resolve(run()));
}

function readableRecord(record: AgentIntentIdentityRecord): AgentIntentIdentityRecord {
  const parsed = AgentIntentIdentityRecordSchema.safeParse(record);
  if (!parsed.success) throw new IdentityStoreInvalidRecordError();
  return parsed.data;
}

/** The `IdentityStorePort` of one environment over the slice; persisting the slice is the app's job. */
export function createIdentityStore(
  host: IdentityStoreHost,
  environment: AgentIntentEnvironment,
): IdentityStorePort {
  const hydratedState = () => {
    const state = host.getState();
    if (!selectIsAgentIntentIdentityHydrated(state)) throw new IdentityStoreLockedError();
    return state;
  };

  const load = (): RecoveredApp18Identity | undefined => {
    const state = hydratedState();
    if (selectIsAgentIntentIdentityCorrupt(state, environment)) {
      throw new IdentityStoreCorruptError(`The stored ${environment} identity is unreadable`);
    }
    const record = selectAgentIntentIdentityRecord(state, environment);
    if (record === undefined) return undefined;
    if (record.trustchain === null) {
      return { status: "pending", memberCredentials: record.memberCredentials };
    }
    return {
      status: "unverified",
      identity: { memberCredentials: record.memberCredentials, trustchain: record.trustchain },
    };
  };

  return {
    load: () => rejectOnThrow(load),

    savePending: memberCredentials =>
      rejectOnThrow(() => {
        const state = hydratedState();
        const recordStored =
          selectAgentIntentIdentityRecord(state, environment) !== undefined ||
          selectIsAgentIntentIdentityCorrupt(state, environment);
        if (recordStored) throw new IdentityStoreConflictError();
        const record = readableRecord({ memberCredentials, trustchain: null });
        host.dispatch(setAgentIntentIdentityRecord({ environment, record }));
      }),

    saveComplete: ({ memberCredentials, trustchain }) =>
      rejectOnThrow(() => {
        hydratedState();
        const record = readableRecord({ memberCredentials, trustchain });
        host.dispatch(setAgentIntentIdentityRecord({ environment, record }));
      }),

    clear: () =>
      rejectOnThrow(() => {
        hydratedState();
        host.dispatch(clearAgentIntentIdentityRecord(environment));
      }),
  };
}
