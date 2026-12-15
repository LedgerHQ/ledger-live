import { AgentIntentIdentityRecordSchema, App18TrustchainSchema } from "./schema";
import type { AgentIntentIdentityRecord, App18Identity, App18Trustchain } from "./types";

type MemberCredentials = AgentIntentIdentityRecord["memberCredentials"];

export function mockMemberCredentials(
  overrides: Partial<MemberCredentials> = {},
): MemberCredentials {
  return AgentIntentIdentityRecordSchema.shape.memberCredentials.parse({
    pubkey: `02${"a".repeat(64)}`,
    privatekey: "1".repeat(64),
    ...overrides,
  });
}

export function mockApp18Trustchain(overrides: Partial<App18Trustchain> = {}): App18Trustchain {
  return App18TrustchainSchema.parse({
    rootId: "root-1",
    walletSyncEncryptionKey: "aa",
    applicationPath: "m/0'/18'/0'",
    ...overrides,
  });
}

export function mockApp18Identity(overrides: Partial<App18Identity> = {}): App18Identity {
  return {
    memberCredentials: mockMemberCredentials(),
    trustchain: mockApp18Trustchain(),
    ...overrides,
  };
}

export function mockAgentIntentIdentityRecord(
  overrides: Partial<AgentIntentIdentityRecord> = {},
): AgentIntentIdentityRecord {
  return AgentIntentIdentityRecordSchema.parse({
    memberCredentials: mockMemberCredentials(),
    trustchain: mockApp18Trustchain(),
    ...overrides,
  });
}
