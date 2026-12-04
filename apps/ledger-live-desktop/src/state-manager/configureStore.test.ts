import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import { getAuthProvider } from "@shared/auth";
import {
  importAgentIntentIdentity,
  setAgentIntentIdentityRecord,
} from "@domain/entity-agent-intent-identity";
import { crypto } from "@ledgerhq/hw-ledger-key-ring-protocol";
import { importTrustchainStoreState } from "@ledgerhq/ledger-key-ring-protocol/store";
import { CHALLENGE } from "@ledgerhq/ledger-key-ring-protocol/__mocks__/challenge";
import type { MemberCredentials } from "@ledgerhq/ledger-key-ring-protocol/types";
import { liveAuthentication } from "@ledgerhq/ledger-key-ring-protocol/utils";
import { setOverride } from "@shared/feature-flags";
import { getEnv } from "@shared/env";
import customCreateStore from "./configureStore";
import { AGENT_INTENT_AUTH_PROVIDER_KEY } from "@shared/api-services";

jest.mock("@shared/env", () => {
  const actual = jest.requireActual<typeof import("@shared/env")>("@shared/env");
  return { ...actual, getEnv: jest.fn(actual.getEnv) };
});

/** The env keys the api services read their config from. */
const SERVICE_ENV_KEYS = [
  "CAL_SERVICE_URL",
  "CARD_BAANX_API_URL",
  "CARD_BAANX_CLIENT_KEY",
  "CARD_BAANX_US_APP_ID",
  "CMC_API_URL",
  "LEDGER_CLIENT_VERSION",
  "LEDGER_COUNTERVALUES_API",
  "PUSH_DEVICES_SERVICE_URL",
  "SWAP_API_BASE",
] as const;

describe("customCreateStore", () => {
  describe("thunk extraArgument", () => {
    it("reads the service env keys at store creation as before, the client version once for all", () => {
      const getEnvMock = jest.mocked(getEnv);
      getEnvMock.mockClear();

      customCreateStore({ fetchRemoteFlags: null });

      const reads = Object.fromEntries(
        SERVICE_ENV_KEYS.map(key => [
          key,
          getEnvMock.mock.calls.filter(([name]) => name === key).length,
        ]),
      );
      expect(reads).toEqual({
        CAL_SERVICE_URL: 1,
        CARD_BAANX_API_URL: 0,
        CARD_BAANX_CLIENT_KEY: 0,
        CARD_BAANX_US_APP_ID: 0,
        CMC_API_URL: 1,
        LEDGER_CLIENT_VERSION: 1,
        LEDGER_COUNTERVALUES_API: 1,
        PUSH_DEVICES_SERVICE_URL: 2,
        SWAP_API_BASE: 0,
      });
    });
  });

  describe("auth provider flow", () => {
    const MEMBER_CREDENTIALS: MemberCredentials = {
      pubkey: "02e3311a12c450604725f02d1a775ef5cdb4a1b832eb41ac6b1302adbe92a612fc",
      privatekey: "873f500bd20783224f7e78d4f8cce3d2bf69eb8008fbd697d20bbea31a721a03",
    };

    const TRUSTCHAIN_ID = "ROOTID";
    const ATTESTATION = crypto.to_hex(liveAuthentication(TRUSTCHAIN_ID));

    const LKRP_TOKEN = makeJwt({ sub: "idp", exp: 4102444800 });
    const KEYCLOAK_JWT = makeJwt({ sub: "keycloak", exp: 4102444800 });

    const queryFn = jest.fn(() => Promise.resolve());

    const endpoints = {
      keycloakAuth: jest.fn<Response, [{ request: Request }]>(),
      lkrpAuth: jest.fn<Response, [{ request: Request }]>(),
      lkrpToken: jest.fn<Response, [{ request: Request }]>(),
      tokenExchange: jest.fn<Response, [{ request: Request }]>(),
    };
    const server = setupServer(
      // Any host and realm: which Keycloak the config resolves to is covered by the setup tests.
      http.get("*/realms/:realm/protocol/openid-connect/auth", endpoints.keycloakAuth),
      http.post(`https://${CHALLENGE.json.host}/openid/v1/authenticate`, endpoints.lkrpAuth),
      http.post(`https://${CHALLENGE.json.host}/openid/v1/token`, endpoints.lkrpToken),
      http.post(`https://${CHALLENGE.json.host}/openid/v1/exchange`, endpoints.tokenExchange),
    );

    beforeAll(() => {
      server.listen({ onUnhandledRequest: "error" });
    });

    beforeEach(() => {
      jest.clearAllMocks();
      server.resetHandlers();
    });

    afterAll(() => {
      server.close();
    });

    it("should execute without a token when ledger auth is disabled by default", async () => {
      const store = customCreateStore({ fetchRemoteFlags: null });

      await getAuthProvider(store.dispatch).withToken({ queryFn });

      expect(queryFn).toHaveBeenCalledWith();
      expect(endpoints.keycloakAuth).not.toHaveBeenCalled();
    });

    it("should authenticate with attestation when trustchain store has a root id", async () => {
      endpoints.keycloakAuth.mockReturnValue(
        HttpResponse.json({ tlv: CHALLENGE.tlv, json: CHALLENGE.json }),
      );
      endpoints.lkrpAuth.mockReturnValue(HttpResponse.json("auth-code-xyz"));
      endpoints.lkrpToken.mockReturnValue(
        HttpResponse.json({ access_token: LKRP_TOKEN, token_type: "Bearer" }),
      );
      endpoints.tokenExchange.mockReturnValue(
        HttpResponse.json({ access_token: KEYCLOAK_JWT, token_type: "Bearer" }),
      );

      const store = customCreateStore({ fetchRemoteFlags: null });
      store.dispatch(setOverride({ key: "lwdAuth", value: { enabled: true } }));
      store.dispatch(
        importTrustchainStoreState({
          trustchain: {
            rootId: TRUSTCHAIN_ID,
            walletSyncEncryptionKey: "wallet-sync-encryption-key",
            applicationPath: "m/0'/16'/0'",
          },
          memberCredentials: MEMBER_CREDENTIALS,
        }),
      );

      await getAuthProvider(store.dispatch).withToken({ queryFn });

      expect(queryFn).toHaveBeenCalledWith(
        expect.objectContaining({ accessToken: KEYCLOAK_JWT, tokenType: "Bearer" }),
      );

      const challengeRequest = await endpoints.lkrpAuth.mock.calls[0][0].request.json();
      expect(challengeRequest).toEqual(
        expect.objectContaining({
          signature: expect.objectContaining({
            credential: expect.objectContaining({ publicKey: MEMBER_CREDENTIALS.pubkey }),
            attestation: ATTESTATION,
          }),
        }),
      );
    });

    describe("agent-intent provider", () => {
      const APP_18_ROOT_ID = "APP18ROOTID";

      function storeWithApp18Identity() {
        const store = customCreateStore({ fetchRemoteFlags: null });
        store.dispatch(importAgentIntentIdentity(undefined));
        store.dispatch(
          setAgentIntentIdentityRecord({
            environment: "production",
            record: {
              memberCredentials: MEMBER_CREDENTIALS,
              trustchain: {
                rootId: APP_18_ROOT_ID,
                walletSyncEncryptionKey: "app-18-encryption-key",
                applicationPath: "m/0'/18'/0'",
              },
            },
          }),
        );
        return store;
      }

      it("should execute without a token while its flag is disabled, even with lwdAuth on", async () => {
        const store = storeWithApp18Identity();
        store.dispatch(setOverride({ key: "lwdAuth", value: { enabled: true } }));

        await getAuthProvider(store.dispatch, AGENT_INTENT_AUTH_PROVIDER_KEY).withToken({
          queryFn,
        });

        expect(queryFn).toHaveBeenCalledWith();
        expect(endpoints.keycloakAuth).not.toHaveBeenCalled();
      });

      it("should sign in again, not reuse the cached token, once the App-18 identity is replaced", async () => {
        endpoints.keycloakAuth.mockImplementation(() =>
          HttpResponse.json({ tlv: CHALLENGE.tlv, json: CHALLENGE.json }),
        );
        endpoints.lkrpAuth.mockImplementation(() => HttpResponse.json("auth-code-xyz"));
        endpoints.lkrpToken.mockImplementation(() =>
          HttpResponse.json({ access_token: LKRP_TOKEN, token_type: "Bearer" }),
        );
        endpoints.tokenExchange.mockImplementation(() =>
          HttpResponse.json({ access_token: KEYCLOAK_JWT, token_type: "Bearer" }),
        );
        const store = storeWithApp18Identity();
        store.dispatch(setOverride({ key: "lwdAgentIntentAuth", value: { enabled: true } }));
        const authProvider = getAuthProvider(store.dispatch, AGENT_INTENT_AUTH_PROVIDER_KEY);
        await authProvider.withToken({ queryFn });
        await authProvider.withToken({ queryFn });
        expect(endpoints.keycloakAuth).toHaveBeenCalledTimes(1);

        const otherRoot = "OTHERROOTID";
        store.dispatch(
          setAgentIntentIdentityRecord({
            environment: "production",
            record: {
              memberCredentials: MEMBER_CREDENTIALS,
              trustchain: {
                rootId: otherRoot,
                walletSyncEncryptionKey: "app-18-encryption-key",
                applicationPath: "m/0'/18'/0'",
              },
            },
          }),
        );
        await authProvider.withToken({ queryFn });

        expect(endpoints.keycloakAuth).toHaveBeenCalledTimes(2);
        const challengeRequest = await endpoints.lkrpAuth.mock.calls[1][0].request.json();
        expect(challengeRequest.signature.attestation).toBe(
          crypto.to_hex(liveAuthentication(otherRoot)),
        );
      });

      it("should sign in the App-18 identity on the agent-intent realm and client", async () => {
        endpoints.keycloakAuth.mockReturnValue(
          HttpResponse.json({ tlv: CHALLENGE.tlv, json: CHALLENGE.json }),
        );
        endpoints.lkrpAuth.mockReturnValue(HttpResponse.json("auth-code-xyz"));
        endpoints.lkrpToken.mockReturnValue(
          HttpResponse.json({ access_token: LKRP_TOKEN, token_type: "Bearer" }),
        );
        endpoints.tokenExchange.mockReturnValue(
          HttpResponse.json({ access_token: KEYCLOAK_JWT, token_type: "Bearer" }),
        );
        const store = storeWithApp18Identity();
        store.dispatch(setOverride({ key: "lwdAgentIntentAuth", value: { enabled: true } }));

        await getAuthProvider(store.dispatch, AGENT_INTENT_AUTH_PROVIDER_KEY).withToken({
          queryFn,
        });

        expect(queryFn).toHaveBeenCalledWith(
          expect.objectContaining({ accessToken: KEYCLOAK_JWT, tokenType: "Bearer" }),
          expect.any(Function),
        );
        const authorizeUrl = new URL(endpoints.keycloakAuth.mock.calls[0][0].request.url);
        expect(authorizeUrl.pathname).toContain("/realms/agent-intent-customers/");
        expect(authorizeUrl.searchParams.get("client_id")).toBe("agentic-client");
        const challengeRequest = await endpoints.lkrpAuth.mock.calls[0][0].request.json();
        expect(challengeRequest).toEqual(
          expect.objectContaining({
            signature: expect.objectContaining({
              credential: expect.objectContaining({ publicKey: MEMBER_CREDENTIALS.pubkey }),
              attestation: crypto.to_hex(liveAuthentication(APP_18_ROOT_ID)),
            }),
          }),
        );
      });
    });
  });
});

function makeJwt(payload: Record<string, unknown>): string {
  const prefix = Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString("base64url");
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${prefix}.${body}.signature`;
}
