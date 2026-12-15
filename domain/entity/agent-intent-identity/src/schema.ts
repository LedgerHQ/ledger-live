import { MemberCredentialsSchema } from "@ledgerhq/ledger-key-ring-protocol/types";
import { z } from "zod";

export const AGENT_INTENT_ENVIRONMENTS = ["production", "staging"] as const;

export const AgentIntentEnvironmentSchema = z.enum(AGENT_INTENT_ENVIRONMENTS);

const RequiredStringSchema = z.string().min(1);

// Loose: a field a later SDK adds to the trustchain must survive a read and the next save.
export const App18TrustchainSchema = z.looseObject({
  rootId: RequiredStringSchema,
  walletSyncEncryptionKey: RequiredStringSchema,
  applicationPath: RequiredStringSchema,
});

/** `trustchain` is null while the credentials are pending. */
export const AgentIntentIdentityRecordSchema = z.object({
  memberCredentials: MemberCredentialsSchema,
  trustchain: App18TrustchainSchema.nullable(),
});
