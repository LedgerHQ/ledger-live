import {
  AGENT_INTENT_IDENTITY_KEY,
  AgentIntentIdentityRecordSchema,
  clearAgentIntentIdentityRecord,
  selectAgentIntentIdentityRecord,
  selectIsAgentIntentIdentityCorrupt,
  selectIsAgentIntentIdentityHydrated,
  selectPersistedAgentIntentIdentity,
  setAgentIntentIdentityRecord,
  type AgentIntentEnvironment,
  type AgentIntentIdentityRecord,
  type AgentIntentIdentityState,
} from "@domain/entity-agent-intent-identity";
import type { UnknownAction } from "@reduxjs/toolkit";
import {
  App18IdentityStaleError,
  IdentityStoreConflictError,
  IdentityStoreCorruptError,
  IdentityStoreInvalidRecordError,
  IdentityStoreLockedError,
  IdentityStoreWriteError,
} from "../errors";
import { sameId } from "../internals/storedIdentity";
import type { IdentityStorePort, RecoveredApp18Identity } from "../ports/identityStore";

export type IdentityStoreHost = {
  /**
   * The slice the app's persistence middleware stores (`readPersistedAgentIntentIdentityState`),
   * not the store state: Redux DevTools can replace that one, and a write decided from it could
   * overwrite the stored identity.
   */
  getState(): { readonly [AGENT_INTENT_IDENTITY_KEY]: AgentIntentIdentityState };
  dispatch(action: UnknownAction): unknown;
};

function rejectOnThrow<T>(run: () => T): Promise<T> {
  return Promise.resolve().then(run);
}

function sameRecord(
  stored: AgentIntentIdentityRecord | undefined,
  record: AgentIntentIdentityRecord,
): boolean {
  return stored !== undefined && JSON.stringify(stored) === JSON.stringify(record);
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

  // Read back after dispatching: a middleware may refuse the action, for a write that failed,
  // without the dispatch throwing.
  const assertStored = (stored: (record: AgentIntentIdentityRecord | undefined) => boolean) => {
    if (!stored(selectAgentIntentIdentityRecord(host.getState(), environment))) {
      throw new IdentityStoreWriteError();
    }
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
        assertStored(stored => sameRecord(stored, record));
      }),

    saveComplete: ({ memberCredentials, trustchain }) =>
      rejectOnThrow(() => {
        const stored = selectAgentIntentIdentityRecord(hydratedState(), environment);
        if (
          stored === undefined ||
          !sameId(stored.memberCredentials.pubkey, memberCredentials.pubkey)
        ) {
          throw new App18IdentityStaleError();
        }
        const record = readableRecord({ memberCredentials, trustchain });
        host.dispatch(setAgentIntentIdentityRecord({ environment, record }));
        assertStored(stored => sameRecord(stored, record));
      }),

    clear: expected =>
      rejectOnThrow(() => {
        const state = hydratedState();
        const record = selectAgentIntentIdentityRecord(state, environment);
        const holdsExpected =
          expected === "corrupt"
            ? selectIsAgentIntentIdentityCorrupt(state, environment)
            : record !== undefined && sameId(record.memberCredentials.pubkey, expected.pubkey);
        if (!holdsExpected) throw new App18IdentityStaleError();
        host.dispatch(clearAgentIntentIdentityRecord(environment));
        // The whole entry, as a corrupt record is never among the readable records.
        if (selectPersistedAgentIntentIdentity(host.getState())?.[environment] !== undefined) {
          throw new IdentityStoreWriteError();
        }
      }),
  };
}
