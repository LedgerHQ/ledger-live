import type { z } from "zod";
import type {
  AgentIntentEnvironmentSchema,
  AgentIntentIdentityRecordSchema,
  App18TrustchainSchema,
} from "./schema";

export type AgentIntentEnvironment = z.infer<typeof AgentIntentEnvironmentSchema>;

export type App18Trustchain = z.infer<typeof App18TrustchainSchema>;

export type AgentIntentIdentityRecord = z.infer<typeof AgentIntentIdentityRecordSchema>;

/** The identity once the device step completed: a trustchain the member credentials belong to. */
export type App18Identity = {
  readonly memberCredentials: AgentIntentIdentityRecord["memberCredentials"];
  readonly trustchain: App18Trustchain;
};

export type AgentIntentIdentityState = {
  /** False until the persisted records were read: a locked desktop store stays unhydrated. */
  readonly isHydrated: boolean;
  readonly records: Readonly<Partial<Record<AgentIntentEnvironment, AgentIntentIdentityRecord>>>;
  readonly corrupt: Readonly<Partial<Record<AgentIntentEnvironment, true>>>;
  /** Persisted entries this version cannot read: corrupt records and unknown environments. */
  readonly preserved: Readonly<Record<string, unknown>>;
};
