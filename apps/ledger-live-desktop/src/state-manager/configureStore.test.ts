import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import { getAuthProvider } from "@shared/auth";
import { KeyRingTreeIdSchema, type KeyRingMemberKeyRecord } from "@domain/entity-key-ring";
import type { AppDispatch } from "./configureStore";
import { importPersistedKeyRingState } from "@features/platform-key-ring";
import {
  keyRingAttestationFixture,
  keyRingAuthChallengeFixture,
} from "@features/platform-key-ring/testing";
import { setOverride } from "@shared/feature-flags";
import { getEnv } from "@shared/env";
import { readOnlyConfigStorage } from "@shared/app-config";
import { loadAppConfig } from "~/setup";
import customCreateStore, { type AppDispatch } from "./configureStore";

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

    it.each([
      ["prod", "https://trustchain.api.live.ledger.com", "https://cloud-sync.api.live.ledger.com"],
      [
        "staging",
        "https://trustchain-backend.api.ledger-test.com",
        "https://cloud-sync-backend.api.ledger-test.com",
      ],
    ] as const)(
      "carries the Ledger Sync backends of the %s app config it is created with",
      (option, keyRingApiBaseUrl, cloudSyncApiBaseUrl) => {
        const store = customCreateStore({
          fetchRemoteFlags: null,
          appConfig: loadAppConfig({
            selections: readOnlyConfigStorage(() => ({ ledgerKeyRing: option })),
            devValues: readOnlyConfigStorage(() => ({})),
          }),
        });

        const dispatch: AppDispatch = store.dispatch;
        const extra = dispatch((_dispatch, _getState, extraArgument) => extraArgument);

        expect(extra).toMatchObject({
          ledgerSyncBackends: { keyRingApiBaseUrl, cloudSyncApiBaseUrl },
        });
      },
    );
  });

  describe("auth provider flow", () => {
    const MEMBER_CREDENTIALS: KeyRingMemberKeyRecord = {
      pubkey: "02e3311a12c450604725f02d1a775ef5cdb4a1b832eb41ac6b1302adbe92a612fc",
      privatekey: "873f500bd20783224f7e78d4f8cce3d2bf69eb8008fbd697d20bbea31a721a03",
    };

    const TRUSTCHAIN_ID = KeyRingTreeIdSchema.parse("ROOTID");
    const ATTESTATION = keyRingAttestationFixture(TRUSTCHAIN_ID);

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
      http.post(
        `https://${keyRingAuthChallengeFixture.json.host}/openid/v1/authenticate`,
        endpoints.lkrpAuth,
      ),
      http.post(
        `https://${keyRingAuthChallengeFixture.json.host}/openid/v1/token`,
        endpoints.lkrpToken,
      ),
      http.post(
        `https://${keyRingAuthChallengeFixture.json.host}/openid/v1/exchange`,
        endpoints.tokenExchange,
      ),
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
        HttpResponse.json({
          tlv: keyRingAuthChallengeFixture.tlv,
          json: keyRingAuthChallengeFixture.json,
        }),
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
      (store.dispatch as AppDispatch)(
        importPersistedKeyRingState({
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
  });
});

function makeJwt(payload: Record<string, unknown>): string {
  const prefix = Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString("base64url");
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${prefix}.${body}.signature`;
}
