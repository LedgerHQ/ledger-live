import {
  AgentIntentEnvironmentSchema,
  AgentIntentIdentityRecordSchema,
  App18TrustchainSchema,
} from "./schema";
import { mockAgentIntentIdentityRecord, mockApp18Trustchain } from "./schema.mock";

describe("AgentIntentEnvironmentSchema", () => {
  it.each(["production", "staging"])("should accept %s", environment => {
    expect(AgentIntentEnvironmentSchema.safeParse(environment).success).toBe(true);
  });

  it("should reject an environment it does not know", () => {
    expect(AgentIntentEnvironmentSchema.safeParse("devnet").success).toBe(false);
  });
});

describe("App18TrustchainSchema", () => {
  it("should keep a field a later SDK adds", () => {
    const grown = { ...mockApp18Trustchain(), version: 2 };

    expect(App18TrustchainSchema.parse(grown)).toEqual(grown);
  });

  it.each(["rootId", "walletSyncEncryptionKey", "applicationPath"])(
    "should reject an empty %s",
    field => {
      expect(
        App18TrustchainSchema.safeParse({ ...mockApp18Trustchain(), [field]: "" }).success,
      ).toBe(false);
    },
  );
});

describe("AgentIntentIdentityRecordSchema", () => {
  it("should accept pending credentials, with no trustchain yet", () => {
    const pending = mockAgentIntentIdentityRecord({ trustchain: null });

    expect(AgentIntentIdentityRecordSchema.parse(pending)).toEqual(pending);
  });

  it("should drop a record field it does not know", () => {
    const record = mockAgentIntentIdentityRecord();

    expect(AgentIntentIdentityRecordSchema.parse({ ...record, extra: "x" })).toEqual(record);
  });

  it("should reject a record without a trustchain field", () => {
    const { memberCredentials } = mockAgentIntentIdentityRecord();

    expect(AgentIntentIdentityRecordSchema.safeParse({ memberCredentials }).success).toBe(false);
  });
});
