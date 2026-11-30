import {
  createAgentEnrollmentChannelHost,
  AGENT_INTENT_LEDGER_WALLET_URL,
  AGENT_KEYCLOAK_ENVIRONMENTS,
  type AgentEnrollmentChannelCompletion,
  type AgentEnrollmentChannelHost,
  type AgentEnrollmentChannelRequest,
  type AgentIntentEnvironment,
  type AgentKeycloakConfig,
} from "@ledgerhq/agent-intent-sdk";
import { AGENT_INTENT_TRUSTCHAIN_URLS } from "../key-ring/constants";
import type { AgentIntentProfileMeta } from "../session/session-store";
import { hasUrlCredentials } from "./profile-format";

const DURATION_RE = /^([1-9]\d*)([smhd])$/;
const DURATION_UNITS_MS = { s: 1_000, m: 60_000, h: 3_600_000, d: 86_400_000 } as const;
const MAX_DURATION_MS = 30 * DURATION_UNITS_MS.d;

export function relayProxyFromEnv(
  environment: NodeJS.ProcessEnv = process.env,
): string | undefined {
  return (
    environment.HTTPS_PROXY ||
    environment.https_proxy ||
    environment.HTTP_PROXY ||
    environment.http_proxy
  );
}

function isDurationUnit(value: string): value is keyof typeof DURATION_UNITS_MS {
  return value in DURATION_UNITS_MS;
}

/** Parses a duration flag such as `--expires-in` (e.g. 45s, 30m, 2h, 1d) into milliseconds. Rejects
 * `0` (an already-expired link) and anything past 30 days (an unreasonable validity window, and
 * large enough values overflow `Date`/`toISOString()` with a cryptic `RangeError`). */
export function parseDurationMs(value: string, flagName = "expires-in"): number {
  const match = DURATION_RE.exec(value);
  const unit = match?.[2];
  if (!match || !unit || !isDurationUnit(unit)) {
    throw new Error(`--${flagName} "${value}" is invalid; use e.g. 45s, 30m, 2h, or 1d.`);
  }
  const ms = Number(match[1]) * DURATION_UNITS_MS[unit];
  if (ms > MAX_DURATION_MS) {
    throw new Error(`--${flagName} "${value}" is too long; the maximum is 30d.`);
  }
  return ms;
}

export function assertServiceUrl(value: string, flagName: string): void {
  if (!/^https?:$/.test(new URL(value).protocol)) {
    throw new Error(`--${flagName} must be an http(s) URL.`);
  }
  if (hasUrlCredentials(value)) {
    throw new Error(
      `--${flagName} must not contain URL credentials (user:pass@) — they would be persisted or ` +
        "echoed back verbatim.",
    );
  }
}

export function isLedgerWalletAppUrl(value: string): boolean {
  try {
    const { href } = new URL(value);
    return href === AGENT_INTENT_LEDGER_WALLET_URL || `${href}/` === AGENT_INTENT_LEDGER_WALLET_URL;
  } catch {
    return false;
  }
}

export function assertAppUrl(value: string, flagName: string): void {
  if (isLedgerWalletAppUrl(value)) return;
  if (!/^https?:$/.test(new URL(value).protocol)) {
    throw new Error(`--${flagName} must be an http(s) URL or ${AGENT_INTENT_LEDGER_WALLET_URL}.`);
  }
  assertServiceUrl(value, flagName);
}

/** A profile keeps an app URL only for Ledger Wallet: its review and recovery links open there. */
export function storedAppUrl(profile: AgentIntentProfileMeta): string | undefined {
  if (profile.appUrl === undefined) return undefined;
  if (isLedgerWalletAppUrl(profile.appUrl)) return AGENT_INTENT_LEDGER_WALLET_URL;
  throw new Error(
    `Agent Intent profile "${profile.profileId}" has an invalid stored app URL — fix the record ` +
      "in session.yaml before using it.",
  );
}

/** Re-checks a service URL read back from session.yaml, which can be edited by hand. */
export function assertStoredServiceUrl(
  profileId: string,
  value: string,
  flagName: string,
  label: string,
): void {
  try {
    assertServiceUrl(value, flagName);
  } catch (e) {
    throw new Error(
      `Agent Intent profile "${profileId}" has an invalid stored ${label} — fix the record in ` +
        "session.yaml before using it.",
      { cause: e },
    );
  }
}

/** Relay timers default to 15 min; stretched so only the signed expiry bounds the wait. */
export function createRelayHost(
  environment: AgentIntentEnvironment,
  expiresInMs: number,
): AgentEnrollmentChannelHost {
  return createAgentEnrollmentChannelHost({
    environment,
    relayBaseUrl: AGENT_INTENT_TRUSTCHAIN_URLS[environment],
    webSocketFactory: url => {
      const proxy = relayProxyFromEnv();
      type BunWebSocketConstructor = new (url: string, options?: Bun.WebSocketOptions) => WebSocket;
      const BunWebSocket = WebSocket as BunWebSocketConstructor;
      return proxy ? new BunWebSocket(url, { proxy }) : new BunWebSocket(url);
    },
    timeouts: { candidateTimeoutMs: expiresInMs, completionTimeoutMs: expiresInMs },
  });
}

export function keycloakOverride(
  environment: AgentIntentEnvironment,
  keycloakBaseUrl: string | undefined,
): { keycloak?: AgentKeycloakConfig } {
  return keycloakBaseUrl === undefined
    ? {}
    : { keycloak: { ...AGENT_KEYCLOAK_ENVIRONMENTS[environment], baseUrl: keycloakBaseUrl } };
}

/**
 * Waits for the relayed completion; SIGINT/SIGTERM close the relay socket and abort the wait.
 * Resolves with the completion once `persist` succeeded, even if only the acknowledgement back to
 * the frontend failed afterwards or a signal arrived while `persist` was in flight.
 */
export function waitForRelayCompletion<Request extends AgentEnrollmentChannelRequest>(
  host: AgentEnrollmentChannelHost,
  input: {
    request: Request;
    authenticate: (completion: AgentEnrollmentChannelCompletion<Request>) => Promise<void>;
    persist: (completion: AgentEnrollmentChannelCompletion<Request>) => Promise<void>;
  },
  interruptedMessage: string,
): Promise<AgentEnrollmentChannelCompletion<Request>> {
  let persisted: AgentEnrollmentChannelCompletion<Request> | undefined;
  let persisting: Promise<void> | undefined;
  let rejectInterrupted!: (reason: Error) => void;
  const interrupted = new Promise<never>((_, reject) => {
    rejectInterrupted = reject;
  });
  const onSignal = () => {
    host.close();
    rejectInterrupted(new Error(interruptedMessage));
  };
  process.once("SIGINT", onSignal);
  process.once("SIGTERM", onSignal);
  const completion = Promise.resolve().then(() =>
    host.waitForCompletion({
      ...input,
      persist: candidate => {
        persisting = input.persist(candidate).then(() => {
          persisted = candidate;
        });
        return persisting;
      },
    }),
  );
  return Promise.race([completion, interrupted])
    .catch(e =>
      Promise.resolve(persisting?.catch(() => undefined)).then(() => {
        if (persisted) return persisted;
        throw e;
      }),
    )
    .finally(() => {
      process.off("SIGINT", onSignal);
      process.off("SIGTERM", onSignal);
    });
}
