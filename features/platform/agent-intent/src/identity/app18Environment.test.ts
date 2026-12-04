import { agentIntentEnvironmentOfSession, ledgerSyncRootIdFor } from "./app18Environment";

const PROD_API = "https://trustchain.api.live.ledger.com";
const STAGING_API = "https://trustchain-backend.api.aws.stg.ldg-tech.com";

describe("agentIntentEnvironmentOfSession", () => {
  it.each([
    ["prod", "production"],
    ["staging", "staging"],
    ["dev", "staging"],
  ])("should store a %s selection under %s", (selection, environment) => {
    expect(
      agentIntentEnvironmentOfSession({
        selections: { ledgerKeyRing: selection },
        default: "prod",
      }),
    ).toBe(environment);
  });

  it.each([
    ["prod", "production"],
    ["staging", "staging"],
  ])("should follow the %s default without a selection", (defaultOption, environment) => {
    expect(agentIntentEnvironmentOfSession({ selections: {}, default: defaultOption })).toBe(
      environment,
    );
  });
});

describe("ledgerSyncRootIdFor", () => {
  const trustchain = { rootId: "root" };

  it("should return the Ledger Sync root when both run on the same backend", () => {
    expect(
      ledgerSyncRootIdFor({
        trustchainApiBaseUrl: `${PROD_API}/`,
        ledgerSync: { apiBaseUrl: PROD_API, trustchain },
      }),
    ).toBe("root");
  });

  it("should return undefined when Ledger Sync runs on another backend", () => {
    expect(
      ledgerSyncRootIdFor({
        trustchainApiBaseUrl: STAGING_API,
        ledgerSync: { apiBaseUrl: PROD_API, trustchain },
      }),
    ).toBeUndefined();
  });

  it("should return undefined without a Ledger Sync trustchain", () => {
    expect(
      ledgerSyncRootIdFor({
        trustchainApiBaseUrl: PROD_API,
        ledgerSync: { apiBaseUrl: PROD_API, trustchain: null },
      }),
    ).toBeUndefined();
  });
});
