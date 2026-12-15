import { afterAll, beforeAll, beforeEach, describe, expect, it } from "bun:test";
import { AuthSDK, type KeycloakToken } from "@ledgerhq/auth";
import { LkrpIdentityProvider } from "@ledgerhq/ledger-key-ring-protocol";
import { initMemberCredentials } from "@ledgerhq/ledger-key-ring-protocol/utils";
import { resetTestSeams } from "../shared/test-seam";
import { KEYCLOAK_TOKEN, makeAuthRoutes, makeJwt } from "../testing/auth-routes";
import { redirectHttpTo } from "../testing/cli-runner";
import { MockServer } from "../testing/mock-server";
import {
  _setTestAuthRequestTimeoutMs,
  createAuthFetch,
  excludeFromAuthDeadline,
  withAuthDeadlineOnRefresh,
} from "./auth-fetch";

describe("excludeFromAuthDeadline", () => {
  it("rejects an async load, whose time it could not measure", () => {
    // @ts-expect-error the time is measured around the call, so load must block synchronously
    const load = excludeFromAuthDeadline(async () => 42);
    expect(load).toThrow(TypeError);
  });
});

function createAuthSdk(): AuthSDK {
  const identity = { trustchain: null, memberCredentials: initMemberCredentials() };
  return new AuthSDK(
    {
      clientId: "ledger-keycloak",
      keycloakBaseUrl: "https://global.api.prd.ledger.com/keycloak",
      keycloakRealm: "ledger-bc-customers",
      disablePkce: true,
    },
    {
      provider: withAuthDeadlineOnRefresh(new LkrpIdentityProvider(() => identity)),
      fetch: createAuthFetch(),
    },
  );
}

describe("withAuthDeadlineOnRefresh", () => {
  const AUTH_TIMEOUT_MS = 500;
  let expiringToken = "";
  let stallRefresh = false;
  let signedChallenges = 0;
  let refreshes = 0;
  let exchanges = 0;
  const server = new MockServer([
    {
      method: "GET",
      match: "/openid/v1/token/refresh",
      response: { access_token: makeJwt({ sub: "lkrp" }), token_type: "Bearer" },
      onRequest: async () => {
        refreshes++;
        if (stallRefresh) await Bun.sleep(3_000);
      },
    },
    {
      method: "POST",
      match: "/openid/v1/exchange",
      response: null,
      onRequest: () =>
        Response.json({
          access_token: exchanges++ === 0 ? expiringToken : KEYCLOAK_TOKEN,
          token_type: "Bearer",
        }),
    },
    ...makeAuthRoutes({
      onAuthenticateRequest: () => {
        signedChallenges++;
      },
    }),
  ]);

  beforeAll(async () => {
    server.start();
    await redirectHttpTo(server.port);
    _setTestAuthRequestTimeoutMs(AUTH_TIMEOUT_MS);
  });
  afterAll(async () => {
    resetTestSeams();
    await redirectHttpTo(null);
    server.stop();
  });
  beforeEach(() => {
    // Within AuthSDK's refresh margin, so the next call refreshes it.
    expiringToken = makeJwt({ sub: "wallet-cli", exp: Math.floor(Date.now() / 1000) + 3 });
    stallRefresh = false;
    signedChallenges = 0;
    refreshes = 0;
    exchanges = 0;
  });

  it("refreshes an expiring token without a new challenge after the login deadline passed", async () => {
    const sdk = createAuthSdk();
    const tokens: string[] = [];
    const queryFn = async (token: KeycloakToken) => {
      tokens.push(token.accessToken);
    };

    await sdk.withToken({ queryFn });
    await Bun.sleep(AUTH_TIMEOUT_MS + 100);
    await sdk.withToken({ queryFn });

    expect(tokens).toEqual([expiringToken, KEYCLOAK_TOKEN]);
    expect(refreshes).toBe(1);
    expect(signedChallenges).toBe(1);
  });

  it("bounds a stalled refresh and its retries by one deadline, then logs in again", async () => {
    const sdk = createAuthSdk();
    const tokens: string[] = [];
    const queryFn = async (token: KeycloakToken) => {
      tokens.push(token.accessToken);
    };
    await sdk.withToken({ queryFn });
    stallRefresh = true;

    const startedAt = Date.now();
    await sdk.withToken({ queryFn });

    // One deadline plus live-network's two retry backoffs (300 + 450 ms), not one deadline per retry
    expect(Date.now() - startedAt).toBeLessThan(AUTH_TIMEOUT_MS + 750 + 500);
    expect(tokens).toEqual([expiringToken, KEYCLOAK_TOKEN]);
    expect(signedChallenges).toBe(2);
  });
});
