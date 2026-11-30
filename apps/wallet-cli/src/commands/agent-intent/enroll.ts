import { defineCommand, option } from "@bunli/core";
import { z } from "zod";
import {
  createAgentEnrollmentRequest,
  createAgentEnrollmentUrl,
  createSoftwareAgentIdentity,
  formatAgentPublicKeyFingerprint,
  SUPPORTED_AGENT_SOURCES,
  AGENT_ENROLLMENT_CHANNEL_VERSION,
  AGENT_ENROLLMENT_WITH_ACCOUNT_ACCESS_VERSION,
  AGENT_INTENT_FRONTEND_URLS,
  AGENT_NAME_MAX_LENGTH,
  AGENT_DESCRIPTION_MAX_LENGTH,
} from "@ledgerhq/agent-intent-sdk";
import { stateDir } from "@bunli/utils";
import {
  APP_NAME,
  Session,
  AGENT_INTENT_ENVIRONMENTS,
  withSessionLock,
  type AgentIntentKeyStore,
} from "../../session/session-store";
import {
  hasAgentIntentSecretKey,
  saveAgentIntentSecretKey,
  deleteAgentIntentSecretKey,
} from "../../key-ring/agent-intent-keychain";
import {
  agentIntentKeyFilePath,
  hasAgentIntentKeyFile,
  saveAgentIntentKeyFile,
  deleteAgentIntentKeyFile,
} from "../../key-ring/agent-intent-key-file";
import { assertOsKeychainAvailable } from "../../key-ring/keychain-entry";
import { KeychainUnavailableError } from "../../key-ring/keychain-unavailable-error";
import { authenticateEnrollmentCompletion } from "../../agent-intent/completion-auth";
import { temporaryStateDirWarning } from "../../agent-intent/temp-state-dir";
import { outputOption, resolveOutputFormat } from "../inputs";
import { PROFILE_ID_RE, PROFILE_ID_MESSAGE } from "../../agent-intent/profile-format";
import {
  AGENT_INTENT_LEDGER_WALLET_URL,
  assertAppUrl,
  isLedgerWalletAppUrl,
} from "../../agent-intent/app-url";
import {
  assertServiceUrl,
  createRelayHost,
  keycloakOverride,
  parseDurationMs,
  waitForRelayCompletion,
} from "../../agent-intent/relay";
import {
  assertNoLiveEnrollListener,
  enrollListenerPaths,
  ErrorLineSchema,
  LISTENER_STARTING_MAX_MS,
  PendingLineSchema,
  readFirstLogJsonLine,
  readLogLinesBeforeFirstJson,
  selfCommand,
  spawnDetached,
  withEnrollListenerLock,
  withEnrollStartLock,
} from "../../agent-intent/detach";
import { CodedCommandError, createCommandOutput, type CommandOutput } from "../../output";
import { errMessage } from "../../shared/error-message";
import { walletCliDebug } from "../../shared/log";
import { writeStderr } from "../../shared/ui";

const NO_KEYCHAIN_HINT =
  "Agent Intent stores the agent key in the OS keychain, so nothing was saved. Re-run with " +
  "--allow-plaintext-key only after the human explicitly agrees to store the agent key " +
  "unencrypted on this machine.";
/** A listener drops a key it saved this close to LISTENER_STARTING_MAX_MS, so `wait` never reports
 * it stuck right before it saves its profile. */
const LISTENER_SAVE_MARGIN_MS = 60_000;
const REFUSED_WRITE_HINT =
  "Unlock the keychain collection and re-run, or re-run with --allow-plaintext-key only after " +
  "the human explicitly agrees to store the agent key unencrypted on this machine.";

/** The session part of `checkProfileAndChooseKeyStore`, which `--detach` checks without the
 * keychain. */
function assertProfileNotInSession(session: Session, profileId: string): void {
  if (session.getAgentIntentProfile(profileId)) {
    throw new Error(
      `Agent Intent profile "${profileId}" already exists. Choose a different --profile id, or ` +
        `run \`wallet-cli agent-intent show --profile ${profileId}\`.`,
    );
  }
  if (session.invalidAgentIntentProfileIds.includes(profileId)) {
    throw new Error(
      `session.yaml has an invalid Agent Intent record for profile "${profileId}". Fix or remove ` +
        "it in session.yaml (or choose a different --profile id) before re-enrolling.",
    );
  }
}

/** Checked once (fast) before generating an identity, and again (authoritative) inside the lock
 * right before writing — a concurrent enroll of the same profile id could pass the first check and
 * still lose the race to the second. Also returns where the agent key will be stored: the second
 * check reuses the first one's keychain probe (`prechecked`) and only re-reads the entry. */
function checkProfileAndChooseKeyStore(
  session: Session,
  profileId: string,
  allowPlaintextKey: boolean,
  prechecked?: AgentIntentKeyStore,
): AgentIntentKeyStore {
  assertProfileNotInSession(session, profileId);
  if (hasAgentIntentKeyFile(profileId)) {
    throw new Error(
      `An agent key file for profile "${profileId}" already exists ` +
        `(${agentIntentKeyFilePath(profileId)}) but is not recorded in the session. Remove it ` +
        "manually (or choose a different --profile id) before re-enrolling.",
    );
  }
  const keyStore = prechecked ?? chooseKeyStore(profileId, allowPlaintextKey);
  return keyStore === "os-keychain" ? checkNoKeychainEntry(profileId, allowPlaintextKey) : keyStore;
}

// An entry that can't be read, e.g. one in a locked collection, may be the only copy of an older
// key. It is never written over: it counts as a keychain that refuses the write.
function checkNoKeychainEntry(profileId: string, allowPlaintextKey: boolean): AgentIntentKeyStore {
  let exists: boolean;
  try {
    exists = hasAgentIntentSecretKey(profileId);
  } catch (e) {
    const failure = {
      linux: `The OS keychain can't read the entry of profile "${profileId}"`,
      elsewhere: `Could not read the OS keychain entry of profile "${profileId}"`,
    };
    assertPlaintextFallbackAllowed(e, failure, allowPlaintextKey);
    writeStderr(
      `⚠ ${failure.linux} (${errMessage(e)}); the agent key goes to the plaintext file ` +
        `${agentIntentKeyFilePath(profileId)} because --allow-plaintext-key was passed.\n`,
    );
    return "plaintext-file";
  }
  if (exists) {
    throw new Error(
      `A keychain entry for profile "${profileId}" already exists but is not recorded in the ` +
        "session. Remove it manually (or choose a different --profile id) before re-enrolling.",
    );
  }
  return "os-keychain";
}

// The OS keychain always wins; the plaintext file is only a consented fallback. Runs before
// anything is generated or printed, so the human never approves a link that can't be saved.
function chooseKeyStore(profileId: string, allowPlaintextKey: boolean): AgentIntentKeyStore {
  try {
    assertOsKeychainAvailable(NO_KEYCHAIN_HINT);
    return "os-keychain";
  } catch (e) {
    if (!allowPlaintextKey || !(e instanceof KeychainUnavailableError)) throw e;
    writeStderr(
      `⚠ No OS keychain is available (${errMessage(e.cause)}); the agent key goes to the ` +
        `plaintext file ${agentIntentKeyFilePath(profileId)} because --allow-plaintext-key was ` +
        "passed.\n",
    );
    return "plaintext-file";
  }
}

// A reachable keychain that can't take the key (a refused write, an unreadable entry) gives way to
// the key file only on Linux and only with --allow-plaintext-key. `failure` names what went wrong,
// in the Linux wording or in the generic error used elsewhere.
function assertPlaintextFallbackAllowed(
  e: unknown,
  failure: { linux: string; elsewhere: string },
  allowPlaintextKey: boolean,
): void {
  if (process.platform !== "linux") {
    throw new Error(
      `${failure.elsewhere} (${errMessage(e)}). Agent Intent needs a working OS keychain: macOS ` +
        "Keychain, Windows Credential Manager, or on Linux a running Secret Service provider " +
        "(e.g. gnome-keyring or KeePassXC) with an unlocked collection. Nothing was saved.",
      { cause: e },
    );
  }
  if (!allowPlaintextKey) {
    throw new KeychainUnavailableError(
      `${failure.linux} (${errMessage(e)}), so nothing was saved. ${REFUSED_WRITE_HINT}`,
      { cause: e },
    );
  }
}

function saveKeyFile(profileId: string, secretKey: string): void {
  try {
    saveAgentIntentKeyFile(profileId, secretKey);
  } catch (e) {
    throw new Error(
      `Could not write the agent key file ${agentIntentKeyFilePath(profileId)} ` +
        `(${errMessage(e)}). Nothing was saved.`,
      { cause: e },
    );
  }
}

// Returns the store the key actually went to: a keychain that refuses the write falls back to the
// key file only on Linux and only with --allow-plaintext-key.
async function saveSecretKey(
  keyStore: AgentIntentKeyStore,
  profileId: string,
  secretKey: string,
  allowPlaintextKey: boolean,
): Promise<AgentIntentKeyStore> {
  if (keyStore === "plaintext-file") {
    saveKeyFile(profileId, secretKey);
    return keyStore;
  }
  try {
    await saveAgentIntentSecretKey(profileId, secretKey);
    return keyStore;
  } catch (e) {
    walletCliDebug("agent-intent: keychain write failed", e);
    // Secret Service gone since the probe is the same condition the probe reports.
    try {
      assertOsKeychainAvailable(NO_KEYCHAIN_HINT);
    } catch (probeError) {
      if (!allowPlaintextKey || !(probeError instanceof KeychainUnavailableError)) throw probeError;
      saveKeyFile(profileId, secretKey);
      writeStderr(
        `⚠ No OS keychain is reachable anymore (${errMessage(e)}); the agent key went to the ` +
          `plaintext file ${agentIntentKeyFilePath(profileId)} because --allow-plaintext-key was ` +
          "passed.\n",
      );
      return "plaintext-file";
    }
    // Reachable but refusing the write, e.g. a locked collection with no one to unlock it.
    const failure = {
      linux: "The OS keychain refused to store the agent key",
      elsewhere: "Could not store the agent's secret key in the OS keychain",
    };
    assertPlaintextFallbackAllowed(e, failure, allowPlaintextKey);
    saveKeyFile(profileId, secretKey);
    writeStderr(
      `⚠ The OS keychain refused the write (${errMessage(e)}); the agent key went to the ` +
        `plaintext file ${agentIntentKeyFilePath(profileId)} because --allow-plaintext-key was ` +
        "passed.\n",
    );
    return "plaintext-file";
  }
}

function assertSavedInTime(startedAt: number, enrollmentExpiresAt: string): void {
  const removed =
    "the key was removed and nothing was saved. Start a fresh enrollment with a new --profile id.";
  if (Date.now() >= Date.parse(enrollmentExpiresAt)) {
    throw new CodedCommandError(
      "enrollment_expired",
      "The enrollment link expired while the OS keychain was storing the agent key (an unlock " +
        `prompt answered late?); ${removed}`,
    );
  }
  const maxMs = LISTENER_STARTING_MAX_MS - LISTENER_SAVE_MARGIN_MS;
  if (Date.now() - startedAt > maxMs) {
    throw new CodedCommandError(
      "listener_stuck",
      `Saving the agent key took over ${maxMs / 60_000} minutes (an OS keychain unlock prompt ` +
        "answered late?), so `agent-intent wait` may already have reported this enrollment " +
        `stuck; ${removed}`,
    );
  }
}

/** The listener's argv, rebuilt from the parsed values of enroll's own options (minus `detach`,
 * `output`, and those left at their default), so options added to `enroll` later carry over
 * without argv parsing. */
function listenerArgs(flags: { [flag: string]: unknown }): string[] {
  const args = ["agent-intent", "enroll"];
  // Only enroll's own options: `flags` also carries bunli's global flags (--help, --version, ...).
  for (const [name, { schema }] of Object.entries(enrollCommand.options ?? {})) {
    const value = flags[name];
    if (name === "detach" || name === "output" || value === undefined) continue;
    // Left at its default, an option stays off the listener's argv: the listener parses it back.
    const fallback = schema.safeParse(undefined);
    if (fallback.success && fallback.data === value) continue;
    if (typeof value !== "string" && typeof value !== "number" && typeof value !== "boolean") {
      throw new TypeError(`--${name} has a value --detach cannot pass on to the listener.`);
    }
    args.push(`--${name}=${String(value)}`);
  }
  args.push("--output=json");
  return args;
}

/** `--detach`: re-runs this enroll without `--detach` as a background listener, then reports the
 * listener's pending line and returns. A listener with no line by the startup timeout (e.g. at a
 * keychain unlock prompt) keeps running and is reported as `enrollment-waiting`, for `wait` to
 * follow. */
async function startDetachedEnroll(
  flags: { profile: string; [flag: string]: unknown },
  out: CommandOutput,
): Promise<void> {
  const profileId = flags.profile;
  const { logPath } = enrollListenerPaths(profileId);
  const args = listenerArgs(flags);

  // The start lock keeps a concurrent --detach for this profile from passing the check, then
  // truncating and sharing the log, until this listener holds its own lock or has failed.
  const { child, first } = await withEnrollStartLock(profileId, async () => {
    // Checked before the spawn truncates the log: a running listener still writes to it, and an
    // existing profile's log is the only record of how its enrollment ended.
    assertNoLiveEnrollListener(profileId);
    assertProfileNotInSession(await Session.read(), profileId);
    const started = spawnDetached(selfCommand(args), logPath);
    try {
      return { child: started, first: await readFirstLogJsonLine(started, logPath) };
    } finally {
      // The listener's stderr only reaches its log: relay what it wrote before its first line, or
      // all of it when it ended without one (e.g. the plaintext key warning that records the
      // human's consent), as a plain enroll shows it. Read under the start lock: a concurrent
      // --detach for this profile truncates the log after it.
      for (const line of readLogLinesBeforeFirstJson(logPath)) writeStderr(`${line}\n`);
    }
  });
  if (first === undefined) {
    // Unreachable in practice: a child that never started reports its spawn error first.
    if (child.pid === undefined)
      throw new Error(`The enrollment listener did not start. See ${logPath}.`);
    out.agentIntentEnrollmentWaiting({ profileId, listenerPid: child.pid, logPath });
    return;
  }
  const pending = PendingLineSchema.safeParse(first);
  if (pending.success) {
    const { enrollmentUrl, fingerprint, expiresAt, keyStore } = pending.data;
    out.agentIntentEnrollmentPending({
      profileId: pending.data.profileId,
      enrollmentUrl,
      fingerprint,
      expiresAt,
      keyStore,
      listenerPid: child.pid,
      logPath,
    });
    return;
  }
  const failure = ErrorLineSchema.safeParse(first);
  if (failure.success) {
    const { code, message } = failure.data.error;
    throw code === undefined ? new Error(message) : new CodedCommandError(code, message);
  }
  child.kill();
  throw new Error(
    `The enrollment listener printed an unexpected first line and was stopped. See ${logPath}.`,
  );
}

function reviewerText(maxLength: number) {
  return z
    .string()
    .max(maxLength)
    .refine(value => value.trim().length > 0, "Must not be blank.");
}

// Verified against agent-intent-frontend's argocd/{stg,prd}/values.yaml BFF_BASE_URL (2026-09-22).
// The SDK has no default of its own for bffBaseUrl, so this stays local.
const DEFAULT_BFF_BASE_URLS = {
  staging: "https://global.api.stg.ledger-test.com/agent-intent",
  production: "https://global.api.prd.ledger.com/agent-intent",
} as const;

const enrollCommand = defineCommand({
  name: "enroll",
  description:
    "Create an Agent Intent profile, print its signed enrollment URL, and wait for the approval to " +
    "be relayed back (no device required).",
  options: {
    profile: option(z.string().regex(PROFILE_ID_RE, PROFILE_ID_MESSAGE), {
      description: "Local profile id used to store and reference this agent's credentials.",
    }),
    name: option(reviewerText(AGENT_NAME_MAX_LENGTH), {
      description: `Agent display name shown to the human reviewer, 1-${AGENT_NAME_MAX_LENGTH} characters.`,
    }),
    description: option(
      reviewerText(AGENT_DESCRIPTION_MAX_LENGTH).default(
        "Remote agent that proposes intents for review.",
      ),
      {
        description: `Agent description shown to the human reviewer, 1-${AGENT_DESCRIPTION_MAX_LENGTH} characters.`,
      },
    ),
    source: option(z.enum(SUPPORTED_AGENT_SOURCES).default("other"), {
      description:
        `Runtime the agent runs in (not its model provider): ${SUPPORTED_AGENT_SOURCES.join(", ")}. ` +
        "Use other if none matches (default: other).",
    }),
    "app-url": option(z.string().url().optional(), {
      description:
        "Agent Intent frontend origin used for the enrollment handoff (default: the environment's " +
        "own frontend). With ledgerwallet://agent-intent/, the enrollment and the profile's later " +
        "review and recovery links open Ledger Wallet.",
    }),
    "expires-in": option(z.string().default("30m"), {
      description: "Enrollment link validity: 45s, 30m, 2h, or 1d (default: 30m).",
    }),
    environment: option(z.enum(AGENT_INTENT_ENVIRONMENTS).default("production"), {
      description: "Agent Intent environment.",
    }),
    "bff-url": option(z.string().url().optional(), {
      description: "Agent Intent BFF base URL (default: the environment's own BFF).",
    }),
    "keycloak-url": option(z.string().url().optional(), {
      description:
        "Keycloak base URL used to prove App-18 membership (default: the environment's).",
    }),
    "allow-plaintext-key": option(z.boolean().default(false), {
      description:
        "Linux only: store the agent key unencrypted in a 0600 file when no Secret Service is " +
        "reachable or it can't take the key (e.g. a locked collection). Use only after the human " +
        "explicitly agrees.",
      argumentKind: "flag",
    }),
    detach: option(z.boolean().default(false), {
      description:
        "Run the approval wait as a background listener: print the enrollment link and exit, then " +
        "check on it with `agent-intent wait`.",
      argumentKind: "flag",
    }),
    output: outputOption,
  },
  handler: async ({ flags }) => {
    const out = createCommandOutput(resolveOutputFormat(flags.output), {
      command: "agent-intent enroll",
      network: "all",
    });
    await out.run(async () => {
      if (flags.detach) {
        await startDetachedEnroll(flags, out);
        return;
      }
      // Held for the whole run, so `agent-intent wait` can tell a live listener from a dead one.
      await withEnrollListenerLock(flags.profile, async () => {
        // Before any keychain access, which can block past the time a `--detach` parent relays stderr.
        const tempStateWarning = temporaryStateDirWarning(stateDir(APP_NAME));
        if (tempStateWarning) writeStderr(tempStateWarning);
        const startedAt = Date.now();
        const expiresInMs = parseDurationMs(flags["expires-in"]);

        const { environment, profile: profileId } = flags;
        const bffBaseUrl = flags["bff-url"] ?? DEFAULT_BFF_BASE_URLS[environment];
        const appUrl = flags["app-url"] ?? AGENT_INTENT_FRONTEND_URLS[environment];
        const keycloakBaseUrl = flags["keycloak-url"];
        assertAppUrl(appUrl, "app-url");
        assertServiceUrl(bffBaseUrl, "bff-url");
        if (keycloakBaseUrl !== undefined) assertServiceUrl(keycloakBaseUrl, "keycloak-url");
        const enrollmentExpiresAt = new Date(Date.now() + expiresInMs).toISOString();

        // Fast, unlocked precheck: fail on an obvious typo/duplicate before spending a keypair
        // generation + signature on it. Not a substitute for the recheck below — a concurrent enroll
        // of the same profile can still pass this one.
        const precheckedKeyStore = checkProfileAndChooseKeyStore(
          await Session.read(),
          profileId,
          flags["allow-plaintext-key"],
        );

        const identity = createSoftwareAgentIdentity();
        const host = createRelayHost(environment, expiresInMs);
        try {
          const request = createAgentEnrollmentRequest(identity, {
            name: flags.name,
            description: flags.description,
            source: flags.source,
            expiresAt: enrollmentExpiresAt,
            channel: host.binding,
          });
          if (request.version !== AGENT_ENROLLMENT_CHANNEL_VERSION) {
            throw new Error("Agent Intent SDK did not build a relay-bound enrollment request.");
          }
          // Built before anything is persisted, so a failure here leaves no profile or keychain entry.
          const enrollmentUrl = createAgentEnrollmentUrl(appUrl, request);

          // Shared with every other command that mutates session.yaml — see withSessionLock's doc.
          const keyStore = await withSessionLock(async () => {
            const session = await Session.read();
            const chosenKeyStore = checkProfileAndChooseKeyStore(
              session,
              profileId,
              flags["allow-plaintext-key"],
              precheckedKeyStore,
            );

            const keyStore = await saveSecretKey(
              chosenKeyStore,
              profileId,
              identity.exportSecretKey(),
              flags["allow-plaintext-key"],
            );
            try {
              // A keychain write blocks until the human answers its unlock prompt, possibly after
              // the link expired or `wait` gave up on this listener: drop the key then.
              assertSavedInTime(startedAt, enrollmentExpiresAt);
              session.addAgentIntentProfile({
                profileId,
                displayName: flags.name,
                description: flags.description,
                source: flags.source,
                environment,
                bffBaseUrl,
                ...(keycloakBaseUrl === undefined ? {} : { keycloakBaseUrl }),
                ...(isLedgerWalletAppUrl(appUrl) && { appUrl: AGENT_INTENT_LEDGER_WALLET_URL }),
                publicKey: identity.publicKey,
                keyStore,
                enrollmentExpiresAt,
                createdAt: new Date().toISOString(),
              });
              session.write();
            } catch (e) {
              // Undo the key write so a retry doesn't hit "keychain entry (or key file) exists but
              // isn't recorded in the session". If the rollback itself fails, say so, so the user
              // knows to remove the keychain entry or key file by hand instead of retrying forever.
              const rolledBack =
                keyStore === "plaintext-file"
                  ? deleteAgentIntentKeyFile(profileId)
                  : deleteAgentIntentSecretKey(profileId);
              if (!rolledBack) {
                const [store, item] =
                  keyStore === "plaintext-file" ? ["key file", "file"] : ["keychain", "entry"];
                throw new Error(
                  `${errMessage(e)} Additionally, the ${store} rollback for profile ` +
                    `"${profileId}" failed — remove that ${item} manually before retrying, ` +
                    `or re-enrolling will refuse it as an orphaned duplicate.`,
                  { cause: e },
                );
              }
              throw e;
            }
            return keyStore;
          });
          if (flags["allow-plaintext-key"] && keyStore === "os-keychain") {
            writeStderr(
              "OS keychain is available: the agent key is stored in the OS keychain and " +
                "--allow-plaintext-key was ignored.\n",
            );
          }

          out.agentIntentEnrollmentPending({
            profileId,
            enrollmentUrl,
            fingerprint: formatAgentPublicKeyFingerprint(identity.publicKey),
            expiresAt: enrollmentExpiresAt,
            keyStore,
          });

          const completion = await waitForRelayCompletion(
            host,
            {
              request,
              authenticate: candidate =>
                authenticateEnrollmentCompletion({
                  completion: candidate,
                  identity,
                  environment,
                  ...keycloakOverride(environment, keycloakBaseUrl),
                }),
              persist: relayed =>
                withSessionLock(async () => {
                  const session = await Session.read();
                  const profile = session.getAgentIntentProfile(profileId);
                  if (
                    !profile ||
                    profile.trustchainId ||
                    profile.publicKey !== identity.publicKey
                  ) {
                    throw new Error(
                      `Agent Intent profile "${profileId}" was removed or changed while waiting for ` +
                        "approval; refusing to record the completion.",
                    );
                  }
                  const access =
                    relayed.version === AGENT_ENROLLMENT_WITH_ACCOUNT_ACCESS_VERSION
                      ? relayed.accountAccess
                      : undefined;
                  session.updateAgentIntentProfile(profileId, {
                    trustchainId: relayed.trustchainId,
                    ...(access && {
                      accountAccess: {
                        mode: access.mode,
                        environment: access.environment,
                        trustchainId: access.trustchainId,
                        applicationPath: access.applicationPath,
                      },
                    }),
                  });
                  session.write();
                }),
            },
            "Enrollment interrupted.",
          ).catch(e => {
            throw new Error(
              `Enrollment did not complete (${e instanceof Error ? e.message : String(e)}). ` +
                `Profile "${profileId}" stays pending and cannot be resumed — start a fresh ` +
                "enrollment with a new --profile id.",
              { cause: e },
            );
          });

          out.agentIntentEnrolled({
            profileId,
            trustchainId: completion.trustchainId,
            ...(completion.version === AGENT_ENROLLMENT_WITH_ACCOUNT_ACCESS_VERSION && {
              accountAccessEnvironment: completion.accountAccess.environment,
            }),
            keyStore,
          });
        } finally {
          host.close();
        }
      });
    });
  },
});

export default enrollCommand;
