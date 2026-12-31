import {
  AGENT_ENROLLMENT_CHANNEL_DEFAULT_TIMEOUTS,
  AGENT_ENROLLMENT_COMPLETION_VERSION,
  AGENT_ENROLLMENT_WITH_ACCOUNT_ACCESS_VERSION,
  AGENT_KEYCLOAK_ENVIRONMENTS,
  createAgentTokenProvider,
  type AgentEnrollmentCompletion,
  type AgentEnrollmentCompletionV2,
  type AgentIntentEnvironment,
  type AgentRecoveryCompletion,
  type AgentKeycloakConfig,
  type SoftwareAgentIdentity,
} from "@ledgerhq/agent-intent-sdk";
import type { JWT, Trustchain, TrustchainSDK } from "@ledgerhq/ledger-key-ring-protocol/types";
import { AGENT_INTENT_TRUSTCHAIN_URLS } from "../key-ring/constants";
import { createAgentLedgerSyncSdk } from "../key-ring/lkrp-sdk";
import { errMessage } from "../shared/error-message";
import { findFailedRequest } from "../shared/failed-request";

// Must match the App-16 permission the frontend grants: OWNER without CAN_ADD_BLOCK.
export const APP_16_CONTROLLED_TEST_PERMISSION = 0xfffffffb;

const SDK_HOST_CHECK_LIMIT_MS = AGENT_ENROLLMENT_CHANNEL_DEFAULT_TIMEOUTS.persistTimeoutMs;
const VERIFICATION_TIMEOUT_MS = SDK_HOST_CHECK_LIMIT_MS - 5_000;

export const APP_16_PATH_RE = /^m\/0'\/16'\/\d+'$/;

type LedgerSyncSdk = Pick<TrustchainSDK, "restoreTrustchain" | "withAuth">;

export type CompletionAuthDependencies = {
  createTokenProvider?: typeof createAgentTokenProvider;
  createLedgerSyncSdk?: (environment: AgentIntentEnvironment) => LedgerSyncSdk;
  verificationTimeoutMs?: number;
};

type SignInDependencies = Pick<
  CompletionAuthDependencies,
  "createTokenProvider" | "verificationTimeoutMs"
>;

type SignInRequest = {
  url: string;
  carriesApproval: boolean;
  status?: number;
  isJsonAnswer?: boolean;
};

const PROXY_AUTHENTICATION_REQUIRED = 407;

export type CompletionAuthInput = {
  completion: AgentEnrollmentCompletion;
  identity: SoftwareAgentIdentity;
  environment: AgentIntentEnvironment;
  keycloak?: AgentKeycloakConfig;
};

/**
 * Proves the relayed completion is real before anything is persisted: the agent key must be a
 * member of the claimed App-18 Trustchain and, when the human shared account access (version 2),
 * hold the expected App-16 permission. Fetches no data.
 */
export async function authenticateEnrollmentCompletion(
  input: CompletionAuthInput,
  dependencies: CompletionAuthDependencies = {},
): Promise<void> {
  const { completion } = input;
  const deadline = verificationDeadline(dependencies);
  const receivedVersion: unknown = completion.version;
  if (completion.version === AGENT_ENROLLMENT_COMPLETION_VERSION) {
    return authenticateApp18Membership(input, dependencies, deadline);
  }
  if (completion.version !== AGENT_ENROLLMENT_WITH_ACCOUNT_ACCESS_VERSION) {
    throw new Error(`Unsupported enrollment completion version ${String(receivedVersion)}.`);
  }
  const { accountAccess } = completion;
  if (accountAccess.environment !== input.environment) {
    throw new Error(
      `Completion is for the ${accountAccess.environment} environment but the profile was ` +
        `enrolled against ${input.environment}.`,
    );
  }
  await authenticateApp18Membership(input, dependencies, deadline);
  await Promise.race([
    verifyLedgerSyncAccess(completion, input.identity, dependencies.createLedgerSyncSdk),
    failAtDeadline(deadline, AGENT_INTENT_TRUSTCHAIN_URLS[accountAccess.environment]),
  ]).catch(e => {
    throw withoutHostOfRefusal(e);
  });
}

/**
 * Proves the agent key is back in the recovered App-18 Trustchain. App-16 access is left untouched
 * by recovery, so it is not re-verified here.
 */
export function authenticateRecoveryCompletion(
  input: Omit<CompletionAuthInput, "completion"> & { completion: AgentRecoveryCompletion },
  dependencies: SignInDependencies = {},
): Promise<void> {
  return authenticateApp18Membership(input, dependencies, verificationDeadline(dependencies));
}

function verificationDeadline({ verificationTimeoutMs }: SignInDependencies): AbortSignal {
  return AbortSignal.timeout(verificationTimeoutMs ?? VERIFICATION_TIMEOUT_MS);
}

function failAtDeadline(deadline: AbortSignal, url: string): Promise<never> {
  return new Promise((_, reject) => {
    const fail = () => reject(withRequest(deadline.reason, { url }));
    if (deadline.aborted) fail();
    else deadline.addEventListener("abort", fail, { once: true });
  });
}

function isRefusal(status: number | undefined): boolean {
  return (
    status !== undefined &&
    status >= 400 &&
    status < 500 &&
    status !== PROXY_AUTHENTICATION_REQUIRED
  );
}

function withoutHostOfRefusal(error: unknown): unknown {
  return isRefusal(findFailedRequest(error)?.status) ? new Error(errMessage(error)) : error;
}

function withHostOfNetworkFailure(error: unknown, request: SignInRequest | undefined): unknown {
  if (!request) return error;
  const { url, status, carriesApproval, isJsonAnswer } = request;
  const hostAnswered = status !== undefined && status < 400;
  const isProxyDenial = status === 403 && !isJsonAnswer;
  const approvalRefused = carriesApproval && isRefusal(status) && !isProxyDenial;
  if (hostAnswered || approvalRefused) return error;
  return withRequest(error, { url, status });
}

function withRequest(error: unknown, request: { url: string; status?: number }): Error {
  return Object.assign(new Error(errMessage(error), { cause: error }), request);
}

async function waitForWholeBody(response: Response): Promise<void> {
  await response.clone().arrayBuffer();
}

function trackSignInRequests(signal: AbortSignal) {
  let last: SignInRequest | undefined;
  const trackedFetch = async (input: string | URL, init?: RequestInit) => {
    const request: SignInRequest = {
      url: input.toString(),
      carriesApproval: init?.method === "POST",
    };
    last = request;
    const response = await fetch(input, { ...init, signal });
    await waitForWholeBody(response);
    request.status = response.status;
    request.isJsonAnswer = response.headers.get("content-type")?.includes("json");
    return response;
  };
  return { fetch: trackedFetch as typeof fetch, lastRequest: () => last };
}

async function authenticateApp18Membership(
  {
    completion,
    identity,
    environment,
    keycloak,
  }: Omit<CompletionAuthInput, "completion"> & { completion: { trustchainId: string } },
  { createTokenProvider = createAgentTokenProvider }: SignInDependencies,
  deadline: AbortSignal,
): Promise<void> {
  const signIn = trackSignInRequests(deadline);
  try {
    await createTokenProvider({
      identity,
      trustchainId: completion.trustchainId,
      keycloak: keycloak ?? AGENT_KEYCLOAK_ENVIRONMENTS[environment],
      fetch: signIn.fetch,
    }).withAccessToken(() => Promise.resolve());
  } catch (e) {
    throw withHostOfNetworkFailure(e, signIn.lastRequest());
  }
}

async function verifyLedgerSyncAccess(
  completion: AgentEnrollmentCompletionV2,
  identity: SoftwareAgentIdentity,
  createLedgerSyncSdk: (
    environment: AgentIntentEnvironment,
  ) => LedgerSyncSdk = createAgentLedgerSyncSdk,
): Promise<void> {
  const { accountAccess } = completion;
  if (!APP_16_PATH_RE.test(accountAccess.applicationPath)) {
    throw new Error("Ledger Sync path is not an App-16 application path.");
  }
  const sdk = createLedgerSyncSdk(accountAccess.environment);
  const credentials = { pubkey: identity.publicKey, privatekey: identity.exportSecretKey() };
  const restored = await sdk.restoreTrustchain(
    {
      rootId: accountAccess.trustchainId,
      applicationPath: accountAccess.applicationPath,
      walletSyncEncryptionKey: "",
    },
    credentials,
  );
  if (
    restored.rootId !== accountAccess.trustchainId ||
    restored.applicationPath !== accountAccess.applicationPath
  ) {
    throw new Error("Restored Ledger Sync identity or application path does not match access.");
  }
  await sdk.withAuth(restored, credentials, jwt => {
    assertControlledTestPermission(jwt, restored);
    return Promise.resolve();
  });
}

function assertControlledTestPermission(jwt: JWT, trustchain: Trustchain): void {
  const permission = jwt.permissions?.[trustchain.rootId]?.[trustchain.applicationPath];
  if (
    typeof permission !== "string" ||
    !/^[0-9a-f]+$/i.test(permission) ||
    Number.parseInt(permission, 16) !== APP_16_CONTROLLED_TEST_PERMISSION
  ) {
    throw new Error("Remote Ledger Sync member must have the App-16 controlled-test permission.");
  }
}
