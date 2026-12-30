import { defineCommand, option } from "@bunli/core";
import { formatAgentPublicKeyFingerprint } from "@ledgerhq/agent-intent-sdk";
import { statSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";
import { z } from "zod";
import { Session, type AgentIntentProfileMeta } from "../../session/session-store";
import { outputOption, resolveOutputFormat } from "../inputs";
import {
  PROFILE_ID_RE,
  PROFILE_ID_MESSAGE,
  agentIntentProfileStatus,
} from "../../agent-intent/profile-format";
import { parseDurationMs, UNVERIFIED_APPROVAL } from "../../agent-intent/relay";
import {
  enrollListenerPaths,
  ErrorLineSchema,
  LISTENER_STARTING_MAX_MS,
  PendingLineSchema,
  readLogJsonLines,
  UnverifiedLineSchema,
} from "../../agent-intent/detach";
import { readLiveLockHolderPid } from "../../shared/file-lock";
import {
  CodedCommandError,
  createCommandOutput,
  type CommandOutput,
  type UnverifiedApproval,
} from "../../output";

const POLL_INTERVAL_MS = 2_000;
/** The SDK fails the relay at the link's expiry, so a pid still in the lock this long after it is
 * one an unclean exit (SIGKILL, SIGHUP) left behind, which the OS may have reused. */
const LISTENER_EXPIRY_GRACE_MS = 60_000;

/** The pending line of the profile's current enrollment, if `line` is it. Matched on the expiry
 * too: a plain `enroll` of a reused profile id leaves an earlier enrollment's log. */
function currentPendingLine(line: Record<string, unknown>, profile: AgentIntentProfileMeta) {
  const pending = PendingLineSchema.safeParse(line);
  return pending.success &&
    pending.data.profileId === profile.profileId &&
    pending.data.expiresAt === profile.enrollmentExpiresAt
    ? pending.data
    : undefined;
}

/** The last error envelope in `lines` after index `start`, if any. */
function lastErrorAfter(lines: Record<string, unknown>[], start: number) {
  for (let i = lines.length - 1; i > start; i--) {
    const failure = ErrorLineSchema.safeParse(lines[i]);
    if (failure.success) return failure.data.error;
  }
  return undefined;
}

function lastUnverifiedApproval(lines: Record<string, unknown>[]): UnverifiedApproval | undefined {
  const last = lines.map(line => UnverifiedLineSchema.safeParse(line).data).findLast(Boolean);
  return last && { message: last.message, host: last.host, hint: last.hint };
}

type LoggedEnrollment = {
  enrollmentUrl?: string;
  unverified?: UnverifiedApproval;
  lastError?: { message: string; hint?: string };
};

function readLoggedEnrollment(logPath: string, profile: AgentIntentProfileMeta): LoggedEnrollment {
  const lines = readLogJsonLines(logPath);
  const start = lines.findIndex(line => currentPendingLine(line, profile));
  if (start === -1) return {};
  return {
    enrollmentUrl: currentPendingLine(lines[start], profile)?.enrollmentUrl,
    unverified: lastUnverifiedApproval(lines.slice(start)),
    lastError: lastErrorAfter(lines, start),
  };
}

/** How long ago the lock was taken: its token is written once, on acquire. A lock released
 * meanwhile reads as fresh, so its dead pid may be reported once, until the next poll or `wait`. */
function lockAgeMs(lockPath: string): number {
  try {
    return Date.now() - statSync(lockPath).mtimeMs;
  } catch {
    return 0;
  }
}

/** Returns how long to keep polling for a profile not saved yet, or reports `enrollment-waiting`
 * at the deadline. A live listener that has not saved its profile yet (keypair, keychain unlock
 * prompt) is starting, for at most LISTENER_STARTING_MAX_MS, then stuck. With none, the error the
 * listener logged before its pending line is reported (e.g. a denied keychain prompt), with its own
 * code when it has one; with no such error, the profile is not found. */
function checkMissingProfile(
  out: CommandOutput,
  profileId: string,
  listenerPid: number | undefined,
  deadline: number,
): number | undefined {
  const { logPath, lockPath } = enrollListenerPaths(profileId);
  if (listenerPid === undefined) {
    // The log of the last --detach run of this id: each spawn truncates it.
    const lines = readLogJsonLines(logPath);
    const failure = lines.some(line => PendingLineSchema.safeParse(line).success)
      ? undefined
      : lastErrorAfter(lines, -1);
    if (failure) {
      throw new CodedCommandError(
        failure.code ?? "listener_exited",
        `${failure.message} Log: ${logPath}.`,
      );
    }
    throw new CodedCommandError(
      "profile_not_found",
      `No Agent Intent profile named "${profileId}". Run \`wallet-cli agent-intent list\` ` +
        "to see your profiles.",
    );
  }
  if (lockAgeMs(lockPath) > LISTENER_STARTING_MAX_MS) {
    throw new CodedCommandError(
      "listener_stuck",
      `No Agent Intent profile named "${profileId}": its enrollment listener (pid ` +
        `${listenerPid}) has not saved it within ${LISTENER_STARTING_MAX_MS / 60_000} minutes, ` +
        "so it is stuck or its pid was reused. Start a fresh enrollment with a new --profile id.",
    );
  }
  const remainingMs = deadline - Date.now();
  if (remainingMs > 0) return remainingMs;
  out.agentIntentEnrollmentWaiting({ profileId, listenerPid });
  return undefined;
}

function exitReason({ lastError, unverified }: LoggedEnrollment): string {
  if (lastError) return ` (last error: ${lastError.message}).${hintSuffix(lastError)}`;
  if (unverified) {
    return ` (the approval could not be verified: ${unverified.message}).${hintSuffix(unverified)}`;
  }
  return ".";
}

function expiryReason({ lastError, unverified }: LoggedEnrollment): string {
  if (unverified) {
    return (
      ` before its approval could be verified (${unverified.message}).` + hintSuffix(unverified)
    );
  }
  if (lastError?.message.includes(UNVERIFIED_APPROVAL)) return exitReason({ lastError });
  return " without an approval.";
}

function hintSuffix({ hint }: { hint?: string }): string {
  return hint === undefined ? "" : ` ${hint}`;
}

/** Fails when no listener can receive the approval any more. An expired link with a live listener
 * passes: a `persist` that started before expiry may still be finishing. */
function assertListenerAlive(
  profile: AgentIntentProfileMeta,
  status: ReturnType<typeof agentIntentProfileStatus>,
  listenerPid: number | undefined,
  logPath: string,
  logged: LoggedEnrollment,
): asserts listenerPid is number {
  if (listenerPid !== undefined) return;
  const { profileId } = profile;
  if (status === "expired") {
    throw new CodedCommandError(
      "enrollment_expired",
      `The enrollment link of profile "${profileId}" expired at ` +
        `${profile.enrollmentExpiresAt}${expiryReason(logged)}` +
        " Start a fresh enrollment with a new --profile id.",
    );
  }
  throw new CodedCommandError(
    "listener_exited",
    `The enrollment listener of profile "${profileId}" is no longer running, so the ` +
      "approval can no longer be received" +
      exitReason(logged) +
      ` Start a fresh enrollment with a new --profile id. Log: ${logPath}.`,
  );
}

/** Reports a final result and returns undefined, or returns how long to keep polling. */
function checkProfile(
  out: CommandOutput,
  profile: AgentIntentProfileMeta,
  listenerPid: number | undefined,
  deadline: number,
  logPath: string,
  logged: LoggedEnrollment,
): number | undefined {
  const { profileId } = profile;
  const status = agentIntentProfileStatus(profile);
  // "recovering" is an enrolled profile with a recovery in flight: enrolled as far as this goes.
  if (profile.trustchainId && (status === "enrolled" || status === "recovering")) {
    out.agentIntentEnrolled({
      profileId,
      trustchainId: profile.trustchainId,
      ...(profile.accountAccess && { accountAccessEnvironment: profile.accountAccess.environment }),
      keyStore: profile.keyStore,
    });
    return undefined;
  }
  const pastGrace = Date.now() > Date.parse(profile.enrollmentExpiresAt) + LISTENER_EXPIRY_GRACE_MS;
  const livePid = pastGrace ? undefined : listenerPid;
  assertListenerAlive(profile, status, livePid, logPath, logged);
  const { enrollmentUrl, unverified } = logged;

  // Capped at the expiry only while it is ahead; past it, --timeout applies as is.
  const end =
    status === "expired" ? deadline : Math.min(deadline, Date.parse(profile.enrollmentExpiresAt));
  const remainingMs = end - Date.now();
  if (remainingMs > 0) return remainingMs;
  out.agentIntentEnrollmentWaiting({
    profileId,
    expiresAt: profile.enrollmentExpiresAt,
    fingerprint: formatAgentPublicKeyFingerprint(profile.publicKey),
    keyStore: profile.keyStore,
    listenerPid: livePid,
    ...(enrollmentUrl === undefined ? {} : { enrollmentUrl }),
    ...(unverified && { unverified }),
  });
  return undefined;
}

/** Polls local state until the enrollment of `profileId` is enrolled, failed, or still pending at
 * `timeoutMs` (or once its link appears, if it had none at the first poll), and reports that on
 * `out`. `intervalMs` is injectable so tests need not sleep. */
export async function pollEnrollment(
  out: CommandOutput,
  profileId: string,
  opts: { timeoutMs: number; intervalMs?: number },
): Promise<void> {
  const { timeoutMs, intervalMs = POLL_INTERVAL_MS } = opts;
  const deadline = Date.now() + timeoutMs;
  const { logPath, lockPath } = enrollListenerPaths(profileId);
  let startedWithLink: boolean | undefined;

  for (;;) {
    // Read before the session: the listener saves its result before releasing the lock, so
    // once the lock reads dead, the session read below already shows anything it saved.
    const listenerPid = readLiveLockHolderPid(lockPath);
    const profile = (await Session.read()).getAgentIntentProfile(profileId);
    const logged = profile ? readLoggedEnrollment(logPath, profile) : {};
    const { enrollmentUrl } = logged;
    // A call that started before the listener logged its link hands the link over once it appears.
    startedWithLink ??= enrollmentUrl !== undefined;
    const linkDeadline = startedWithLink || enrollmentUrl === undefined ? deadline : Date.now();
    const waitMs = profile
      ? checkProfile(out, profile, listenerPid, linkDeadline, logPath, logged)
      : checkMissingProfile(out, profileId, listenerPid, deadline);
    if (waitMs === undefined) return;
    await sleep(Math.min(intervalMs, waitMs));
  }
}

export default defineCommand({
  name: "wait",
  description:
    "Wait a bounded time for an `agent-intent enroll` started on this machine to complete, from " +
    "local state only, and report enrolled, still pending, or failed.",
  options: {
    profile: option(z.string().regex(PROFILE_ID_RE, PROFILE_ID_MESSAGE), {
      description: "Local profile id passed to `agent-intent enroll`.",
    }),
    timeout: option(z.string().default("25s"), {
      description:
        "How long to wait before reporting a still-pending enrollment: 25s, 2m, ... (default: " +
        "25s, at most until the enrollment link expires).",
    }),
    output: outputOption,
  },
  handler: async ({ flags }) => {
    const out = createCommandOutput(resolveOutputFormat(flags.output), {
      command: "agent-intent wait",
      network: "all",
    });
    await out.run(() =>
      pollEnrollment(out, flags.profile, {
        timeoutMs: parseDurationMs(flags.timeout, "timeout"),
      }),
    );
  },
});
