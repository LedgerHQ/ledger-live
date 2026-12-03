import { isPlainObject } from "./internals";
import {
  AGENT_INTENT_ENVIRONMENTS,
  AgentIntentEnvironmentSchema,
  AgentIntentIdentityRecordSchema,
} from "./schema";
import type {
  AgentIntentEnvironment,
  AgentIntentIdentityRecord,
  AgentIntentIdentityState,
} from "./types";

type ParsedRecords = Pick<AgentIntentIdentityState, "records" | "corrupt" | "preserved">;

function isEnvironment(key: string): key is AgentIntentEnvironment {
  return AgentIntentEnvironmentSchema.safeParse(key).success;
}

export function parsePersistedIdentityRecords(value: unknown): ParsedRecords {
  if (value === undefined || value === null) return { records: {}, corrupt: {}, preserved: {} };
  if (!isPlainObject(value)) {
    const everyEnvironment = AGENT_INTENT_ENVIRONMENTS.map(
      (environment): [AgentIntentEnvironment, true] => [environment, true],
    );
    return { records: {}, corrupt: Object.fromEntries(everyEnvironment), preserved: {} };
  }

  const records: [AgentIntentEnvironment, AgentIntentIdentityRecord][] = [];
  const corrupt: [AgentIntentEnvironment, true][] = [];
  const preserved: [string, unknown][] = [];
  for (const [key, persisted] of Object.entries(value)) {
    if (!isEnvironment(key)) {
      preserved.push([key, persisted]);
      continue;
    }
    const record = AgentIntentIdentityRecordSchema.safeParse(persisted);
    if (record.success) {
      records.push([key, record.data]);
    } else {
      corrupt.push([key, true]);
      preserved.push([key, persisted]);
    }
  }
  return {
    records: Object.fromEntries(records),
    corrupt: Object.fromEntries(corrupt),
    preserved: Object.fromEntries(preserved),
  };
}
