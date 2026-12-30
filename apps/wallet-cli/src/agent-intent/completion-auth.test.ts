import "../live-common-setup";
import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import {
  AGENT_KEYCLOAK_ENVIRONMENTS,
  createSoftwareAgentIdentity,
  type AgentEnrollmentCompletion,
  type AgentEnrollmentCompletionV2,
  type AgentKeycloakConfig,
} from "@ledgerhq/agent-intent-sdk";
import type { JWT, MemberCredentials, Trustchain } from "@ledgerhq/ledger-key-ring-protocol/types";
import {
  authenticateEnrollmentCompletion,
  authenticateRecoveryCompletion,
  type CompletionAuthDependencies,
} from "./completion-auth";
import { AGENT_INTENT_TRUSTCHAIN_URLS } from "../key-ring/constants";
import { refuseAgentDevice } from "../key-ring/lkrp-sdk";
import { failedRequestHint, findFailedRequest } from "../shared/failed-request";

const identity = createSoftwareAgentIdentity();
const APP16_ROOT = "app16-root";
const APP16_PATH = "m/0'/16'/0'";

function makeCompletion(
  accountAccess: Partial<AgentEnrollmentCompletionV2["accountAccess"]> = {},
): AgentEnrollmentCompletionV2 {
  return {
    version: 2,
    agentPubkey: identity.publicKey,
    trustchainId: "app18-root",
    accountAccess: {
      mode: "direct-app16-key-reader",
      environment: "staging",
      trustchainId: APP16_ROOT,
      applicationPath: APP16_PATH,
      ...accountAccess,
    },
  };
}

let tokenProviderInputs: Array<Record<string, unknown>>;
let tokenError: Error | undefined;
let restoreError: Error | undefined;
let ledgerSyncEnvironments: string[];
let restoreCalls: Array<{ trustchain: Trustchain; credentials: MemberCredentials }>;
let restoredOverride: Partial<Trustchain>;
let jwtPermission: string | undefined;
let withAuthCalled: boolean;

function makeDependencies(): CompletionAuthDependencies {
  return {
    createTokenProvider: input => {
      tokenProviderInputs.push(input);
      return {
        withAccessToken: query => (tokenError ? Promise.reject(tokenError) : query("access-token")),
      };
    },
    createLedgerSyncSdk: environment => {
      ledgerSyncEnvironments.push(environment);
      return {
        restoreTrustchain: (trustchain, credentials) => {
          restoreCalls.push({ trustchain, credentials });
          if (restoreError) return Promise.reject(restoreError);
          return Promise.resolve({
            ...trustchain,
            walletSyncEncryptionKey: "key",
            ...restoredOverride,
          });
        },
        withAuth: <T>(
          trustchain: Trustchain,
          _credentials: MemberCredentials,
          job: (jwt: JWT) => Promise<T>,
        ) => {
          withAuthCalled = true;
          const permissions =
            jwtPermission === undefined
              ? {}
              : { [trustchain.rootId]: { [trustchain.applicationPath ?? ""]: jwtPermission } };
          return job({ accessToken: "jwt", permissions });
        },
      };
    },
  };
}

function authenticate(
  completion: AgentEnrollmentCompletion = makeCompletion(),
  overrides: { environment?: "staging" | "production"; keycloak?: AgentKeycloakConfig } = {},
) {
  return authenticateEnrollmentCompletion(
    {
      completion,
      identity,
      environment: overrides.environment ?? "staging",
      keycloak: overrides.keycloak,
    },
    makeDependencies(),
  );
}

describe("authenticateEnrollmentCompletion", () => {
  beforeEach(() => {
    tokenProviderInputs = [];
    tokenError = undefined;
    ledgerSyncEnvironments = [];
    restoreCalls = [];
    restoreError = undefined;
    restoredOverride = {};
    jwtPermission = "fffffffb";
    withAuthCalled = false;
  });

  it("accepts a completion whose App-18 token and App-16 permission both check out", async () => {
    await authenticate();

    expect(tokenProviderInputs[0]).toMatchObject({
      trustchainId: "app18-root",
      keycloak: AGENT_KEYCLOAK_ENVIRONMENTS.staging,
    });
    expect(ledgerSyncEnvironments).toEqual(["staging"]);
    expect(restoreCalls[0]).toEqual({
      trustchain: { rootId: APP16_ROOT, applicationPath: APP16_PATH, walletSyncEncryptionKey: "" },
      credentials: { pubkey: identity.publicKey, privatekey: identity.exportSecretKey() },
    });
    expect(withAuthCalled).toBe(true);
  });

  it("accepts a version-1 completion on App-18 membership alone, without touching App-16", async () => {
    await authenticate({ version: 1, agentPubkey: identity.publicKey, trustchainId: "app18-root" });

    expect(tokenProviderInputs[0]).toMatchObject({ identity, trustchainId: "app18-root" });
    expect(ledgerSyncEnvironments).toEqual([]);
    expect(withAuthCalled).toBe(false);
  });

  it("rejects a version-1 completion when no App-18 token can be acquired", async () => {
    tokenError = new Error("not a member");

    await expect(
      authenticate({ version: 1, agentPubkey: identity.publicKey, trustchainId: "app18-root" }),
    ).rejects.toThrow("not a member");
  });

  it("rejects a completion version it does not know, before any check", async () => {
    const futureCompletion = {
      ...makeCompletion(),
      version: 3,
    } as unknown as AgentEnrollmentCompletion;

    await expect(authenticate(futureCompletion)).rejects.toThrow(
      "Unsupported enrollment completion version 3.",
    );
    expect(tokenProviderInputs).toEqual([]);
    expect(ledgerSyncEnvironments).toEqual([]);
  });

  it("uses the keycloak override when one is given", async () => {
    const keycloak = { ...AGENT_KEYCLOAK_ENVIRONMENTS.staging, baseUrl: "https://kc.example.com" };

    await authenticate(makeCompletion(), { keycloak });

    expect(tokenProviderInputs[0]).toMatchObject({ keycloak });
  });

  it("rejects an account access environment that differs from the profile's", async () => {
    await expect(authenticate(makeCompletion({ environment: "production" }))).rejects.toThrow(
      "Completion is for the production environment but the profile was enrolled against staging.",
    );
    expect(tokenProviderInputs).toHaveLength(0);
  });

  it("fails without touching App-16 when no App-18 token can be acquired", async () => {
    tokenError = new Error("not a member");

    await expect(authenticate()).rejects.toThrow("not a member");
    expect(restoreCalls).toHaveLength(0);
  });

  it("rejects an application path outside App-16", async () => {
    await expect(authenticate(makeCompletion({ applicationPath: "m/0'/17'/0'" }))).rejects.toThrow(
      "Ledger Sync path is not an App-16 application path.",
    );
    expect(restoreCalls).toHaveLength(0);
  });

  it("rejects a restored trustchain whose root id differs from the access", async () => {
    restoredOverride = { rootId: "other-root" };

    await expect(authenticate()).rejects.toThrow(
      "Restored Ledger Sync identity or application path does not match access.",
    );
    expect(withAuthCalled).toBe(false);
  });

  it("rejects a restored trustchain whose application path differs from the access", async () => {
    restoredOverride = { applicationPath: "m/0'/16'/1'" };

    await expect(authenticate()).rejects.toThrow(
      "Restored Ledger Sync identity or application path does not match access.",
    );
  });

  it.each([
    ["a different permission", "ffffffff"],
    ["a non-hex permission", "owner"],
    ["no permission", undefined],
  ])("rejects a JWT carrying %s for the App-16 path", async (_label, permission) => {
    jwtPermission = permission;

    await expect(authenticate()).rejects.toThrow(
      "Remote Ledger Sync member must have the App-16 controlled-test permission.",
    );
  });
});

describe("authenticateEnrollmentCompletion when Ledger Sync access can't be read", () => {
  const LEDGER_SYNC_URL = "https://trustchain.api.live.ledger.com/v1/authenticate";

  beforeEach(() => {
    tokenProviderInputs = [];
    tokenError = undefined;
    ledgerSyncEnvironments = [];
    restoreCalls = [];
    restoreError = undefined;
    restoredOverride = {};
  });

  it("names no host when the service refuses the agent, so it never reads as a blocked host", async () => {
    restoreError = Object.assign(new Error("not a member"), {
      name: "LedgerAPI4xx",
      url: LEDGER_SYNC_URL,
      status: 403,
    });

    const error = await authenticate().catch((e: unknown) => e);

    expect(error).toMatchObject({ message: "not a member" });
    expect(findFailedRequest(error)).toBeUndefined();
  });

  it("names the host that gave no answer", async () => {
    restoreError = Object.assign(new Error("Socket is closed"), {
      config: { url: LEDGER_SYNC_URL },
    });

    const error = await authenticate().catch((e: unknown) => e);

    expect(findFailedRequest(error)?.host).toBe("trustchain.api.live.ledger.com");
  });

  it("names the host when a proxy asks for credentials", async () => {
    restoreError = Object.assign(new Error("Proxy Authentication Required"), {
      name: "LedgerAPI4xx",
      url: LEDGER_SYNC_URL,
      status: 407,
    });

    const error = await authenticate().catch((e: unknown) => e);

    expect(findFailedRequest(error)).toEqual({
      host: "trustchain.api.live.ledger.com",
      status: 407,
    });
  });

  it.each(["restoreTrustchain", "withAuth"] as const)(
    "names the host when %s never answers, before the SDK host gives up on the check",
    async stalledCall => {
      const dependencies = makeDependencies();
      const error = await authenticateEnrollmentCompletion(
        { completion: makeCompletion(), identity, environment: "staging" },
        {
          ...dependencies,
          verificationTimeoutMs: 10,
          createLedgerSyncSdk: environment => ({
            ...dependencies.createLedgerSyncSdk!(environment),
            [stalledCall]: () => new Promise<never>(() => {}),
          }),
        },
      ).catch((e: unknown) => e);

      expect(findFailedRequest(error)).toEqual({
        host: new URL(AGENT_INTENT_TRUSTCHAIN_URLS.staging).hostname,
        status: undefined,
        noAnswerCause: { kind: "timeout", code: "TimeoutError" },
      });
    },
    1_000,
  );
});

describe("authenticateEnrollmentCompletion over the SDK's own sign-in", () => {
  const originalFetch = globalThis.fetch;
  const KEYCLOAK_HOST = "global.api.prd.ledger.com";
  const TRUSTCHAIN_HOST = "trustchain.api.live.ledger.com";
  const CHALLENGE = {
    tlv: ["01", "02", "12", "14", "15", "16", "20", "32", "33", "60"]
      .map(tag => `${tag}0100`)
      .join(""),
    json: { host: TRUSTCHAIN_HOST },
  };

  function answerWith(answer: (url: URL, init?: RequestInit) => Response | Promise<Response>) {
    globalThis.fetch = (async (input: string | URL, init?: RequestInit) =>
      answer(new URL(input), init)) as typeof fetch;
  }

  function signIn(verificationTimeoutMs?: number): Promise<unknown> {
    return authenticateEnrollmentCompletion(
      {
        completion: { version: 1, agentPubkey: identity.publicKey, trustchainId: "app18-root" },
        identity,
        environment: "production",
      },
      { verificationTimeoutMs },
    ).catch((e: unknown) => e);
  }

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("asks to allow Keycloak when a sandbox proxy answers 403 in its place", async () => {
    answerWith(() => new Response("blocked-by-allowlist", { status: 403 }));

    const failedRequest = findFailedRequest(await signIn());

    expect(failedRequest).toEqual({ host: KEYCLOAK_HOST, status: 403 });
    expect(failedRequestHint(failedRequest!)).toContain(
      `allow ${KEYCLOAK_HOST} in its network allowlist`,
    );
  });

  it("names Keycloak when the connection is cut", async () => {
    answerWith(url => {
      throw Object.assign(new TypeError("The socket connection was closed unexpectedly."), {
        code: "ECONNRESET",
        path: url.href,
      });
    });

    expect(findFailedRequest(await signIn())).toEqual({ host: KEYCLOAK_HOST, status: undefined });
  });

  it("names a host that never answers before the SDK host gives up on the check", async () => {
    answerWith(
      (_url, init) =>
        new Promise((_, reject) => {
          init?.signal?.addEventListener("abort", () => reject(init.signal?.reason));
        }),
    );

    expect(findFailedRequest(await signIn(10))).toEqual({
      host: KEYCLOAK_HOST,
      status: undefined,
      noAnswerCause: { kind: "timeout", code: "TimeoutError" },
    });
  });

  it.each([401, 403])(
    "names no host when the service refuses the agent with HTTP %p, so it never reads as a blocked host",
    async status => {
      answerWith((_url, init) =>
        init?.method === "POST"
          ? Response.json({ message: "not a member" }, { status })
          : Response.json(CHALLENGE),
      );

      const error = await signIn();

      expect(error).toMatchObject({
        message: `oidc-authenticate authentication request failed with HTTP ${status}: not a member`,
      });
      expect(findFailedRequest(error)).toBeUndefined();
    },
  );

  it.each([
    [403, "Proxy refused to open a tunnel: 403 Forbidden"],
    [407, "Proxy Authentication Required"],
  ])(
    "names the host when a proxy answers the approval check with HTTP %p",
    async (status, body) => {
      answerWith((_url, init) =>
        init?.method === "POST" ? new Response(body, { status }) : Response.json(CHALLENGE),
      );

      expect(findFailedRequest(await signIn())).toEqual({ host: TRUSTCHAIN_HOST, status });
    },
  );

  it.each([200, 401])(
    "names a host that sends HTTP %p and then stalls, as a timeout without that status",
    async status => {
      answerWith((_url, init) =>
        init?.method === "POST"
          ? new Response(
              new ReadableStream({
                start: body =>
                  init.signal?.addEventListener("abort", () => body.error(init.signal?.reason)),
              }),
              { status, headers: { "content-type": "application/json" } },
            )
          : Response.json(CHALLENGE),
      );

      expect(findFailedRequest(await signIn(50))).toEqual({
        host: TRUSTCHAIN_HOST,
        status: undefined,
        noAnswerCause: { kind: "timeout", code: "TimeoutError" },
      });
    },
  );

  it("names no host for a complete answer it can't read", async () => {
    answerWith(() => new Response("not json"));

    const error = await signIn();

    expect(error).toBeInstanceOf(Error);
    expect(findFailedRequest(error)).toBeUndefined();
  });

  it("names the service that fails while checking the agent", async () => {
    answerWith((_url, init) =>
      init?.method === "POST"
        ? new Response("unavailable", { status: 503 })
        : Response.json(CHALLENGE),
    );

    expect(findFailedRequest(await signIn())).toEqual({ host: TRUSTCHAIN_HOST, status: 503 });
  });
});

describe("refuseAgentDevice", () => {
  it("throws if the software-only Ledger Sync SDK ever asks for a device", () => {
    expect(() =>
      refuseAgentDevice("device-id")(() => {
        throw new Error("job should never run");
      }),
    ).toThrow("Ledger Sync unexpectedly requested a device in software-only agent mode.");
  });
});

describe("authenticateRecoveryCompletion", () => {
  const recovery = {
    version: 3,
    recovery: true,
    agentPubkey: identity.publicKey,
    previousTrustchainId: "app18-root",
    requestSignature: "ab".repeat(64),
    trustchainId: "app18-root",
  } as const;

  beforeEach(() => {
    tokenProviderInputs = [];
    tokenError = undefined;
    ledgerSyncEnvironments = [];
    withAuthCalled = false;
  });

  it("proves App-18 membership of the recovered trustchain without touching App-16", async () => {
    await authenticateRecoveryCompletion(
      { completion: recovery, identity, environment: "production" },
      makeDependencies(),
    );

    expect(tokenProviderInputs[0]).toMatchObject({
      identity,
      trustchainId: "app18-root",
      keycloak: AGENT_KEYCLOAK_ENVIRONMENTS.production,
    });
    expect(ledgerSyncEnvironments).toEqual([]);
    expect(withAuthCalled).toBe(false);
  });

  it("fails when no App-18 token can be acquired", async () => {
    tokenError = new Error("not a member");

    await expect(
      authenticateRecoveryCompletion(
        { completion: recovery, identity, environment: "production" },
        makeDependencies(),
      ),
    ).rejects.toThrow("not a member");
  });
});
