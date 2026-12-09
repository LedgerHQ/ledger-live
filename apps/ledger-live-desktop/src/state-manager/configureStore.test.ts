import { HttpResponse, delay, http } from "msw";
import { setupServer } from "msw/node";
import { AUTH_TIMEOUT_MS, getAuthProvider } from "@shared/auth";
import { KeyRingTreeIdSchema, type KeyRingMemberKeyRecord } from "@domain/entity-key-ring";
import type { AppDispatch } from "./configureStore";
import { importPersistedKeyRingState } from "@features/platform-key-ring";
import {
  keyRingAttestationFixture,
  keyRingAuthChallengeFixture,
} from "@features/platform-key-ring/testing";
import { setOverride } from "@shared/feature-flags";
import { getEnv } from "@shared/env";
import customCreateStore from "./configureStore";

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

    function createSignedInStore() {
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
      return store;
    }

    function answerSignInsWith(keycloakJwtsInOrder: [...string[], string]) {
      endpoints.keycloakAuth.mockImplementation(() =>
        HttpResponse.json({
          tlv: keyRingAuthChallengeFixture.tlv,
          json: keyRingAuthChallengeFixture.json,
        }),
      );
      endpoints.lkrpAuth.mockImplementation(() => HttpResponse.json("auth-code-xyz"));
      endpoints.lkrpToken.mockImplementation(() =>
        HttpResponse.json({ access_token: LKRP_TOKEN, token_type: "Bearer" }),
      );
      endpoints.tokenExchange.mockImplementation(
        keycloakTokenResponse(keycloakJwtsInOrder[keycloakJwtsInOrder.length - 1]),
      );
      for (const jwt of keycloakJwtsInOrder.slice(0, -1)) {
        endpoints.tokenExchange.mockImplementationOnce(keycloakTokenResponse(jwt));
      }
    }

    it("should execute without a token when ledger auth is disabled by default", async () => {
      const store = customCreateStore({ fetchRemoteFlags: null });

      await getAuthProvider(store.dispatch).withToken({ queryFn });

      expect(queryFn).toHaveBeenCalledWith();
      expect(endpoints.keycloakAuth).not.toHaveBeenCalled();
    });

    it("should authenticate with attestation when trustchain store has a root id", async () => {
      answerSignInsWith([KEYCLOAK_JWT]);
      const store = createSignedInStore();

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

    describe("when a step of the sign-in or renewal stalls", () => {
      beforeEach(() => {
        jest.spyOn(console, "warn").mockImplementation(() => undefined);
      });

      afterEach(() => {
        jest.useRealTimers();
        jest.mocked(console.warn).mockRestore();
      });

      it("should end the sign-in at the limit when the Keycloak challenge stalls", async () => {
        server.use(
          http.get("*/realms/:realm/protocol/openid-connect/auth", () => delay("infinite")),
        );
        const store = createSignedInStore();
        jest.useFakeTimers({ doNotFake: ["nextTick", "setImmediate", "queueMicrotask"] });

        const outcome = getAuthProvider(store.dispatch)
          .withToken({ queryFn })
          .then(
            () => "resolved",
            (error: unknown) => error,
          );
        await jest.advanceTimersByTimeAsync(AUTH_TIMEOUT_MS);

        expect(await outcome).toEqual(
          expect.objectContaining({
            name: "AuthTimeoutError",
            message: `The Keycloak challenge took longer than ${AUTH_TIMEOUT_MS} ms`,
          }),
        );
        expect(endpoints.lkrpAuth).not.toHaveBeenCalled();
        expect(queryFn).not.toHaveBeenCalled();
      });

      it("should sign in again when the token renewal stalls", async () => {
        const lkrpRefresh = jest.fn(() => delay("infinite"));
        server.use(
          http.get(
            `https://${keyRingAuthChallengeFixture.json.host}/openid/v1/token/refresh`,
            lkrpRefresh,
          ),
        );
        answerSignInsWith([makeJwt({ sub: "keycloak", exp: 1 }), KEYCLOAK_JWT]);
        const authProvider = getAuthProvider(createSignedInStore().dispatch);
        await authProvider.withToken({ queryFn });
        jest.useFakeTimers({ doNotFake: ["nextTick", "setImmediate", "queueMicrotask"] });

        const renewed = authProvider.withToken({ queryFn });
        await jest.advanceTimersByTimeAsync(AUTH_TIMEOUT_MS);
        await renewed;

        expect(lkrpRefresh).toHaveBeenCalledTimes(1);
        expect(console.warn).toHaveBeenCalledTimes(1);
        expect(console.warn).toHaveBeenCalledWith(
          `The token renewal took longer than ${AUTH_TIMEOUT_MS} ms`,
        );
        expect(endpoints.lkrpAuth).toHaveBeenCalledTimes(2);
        expect(queryFn).toHaveBeenLastCalledWith(
          expect.objectContaining({ accessToken: KEYCLOAK_JWT }),
        );
      });
    });
  });
});

function keycloakTokenResponse(jwt: string) {
  return () => HttpResponse.json({ access_token: jwt, token_type: "Bearer" });
}

function makeJwt(payload: Record<string, unknown>): string {
  const prefix = Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString("base64url");
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${prefix}.${body}.signature`;
}
