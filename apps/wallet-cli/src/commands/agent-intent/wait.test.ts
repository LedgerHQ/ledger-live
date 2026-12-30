import "../../live-common-setup";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { CliProcessExitError } from "../../cli-process-exit-error";
import { createCommandOutput } from "../../output";
import { installOutputCapture } from "../../shared/ui";
import { pointStateHomeAt } from "../../testing/state-home";
import {
  activateAgentIntentMocks,
  deactivateAgentIntentMocks,
} from "./__test-helpers__/agent-intent-mocks";

type Profile = Record<string, unknown>;

/** What each successive `Session.read` returns for the profile; the last entry repeats. */
let profileReads: Array<Profile | undefined>;
let sessionReadCalls: number;
/** Runs inside the first `Session.read`, before it returns. */
let onFirstSessionRead: () => Promise<void>;

beforeAll(() =>
  activateAgentIntentMocks({
    sessionRead: async () => {
      if (sessionReadCalls === 0) await onFirstSessionRead();
      const profile = profileReads[Math.min(sessionReadCalls, profileReads.length - 1)];
      sessionReadCalls++;
      return { getAgentIntentProfile: (_profileId: string) => profile };
    },
  }),
);
afterAll(() => deactivateAgentIntentMocks());

let stateHome: string;
let restoreStateHome: () => void;
beforeAll(() => {
  stateHome = mkdtempSync(join(tmpdir(), "wallet-cli-wait-test-"));
  restoreStateHome = pointStateHomeAt(stateHome);
});
afterAll(() => {
  restoreStateHome();
  rmSync(stateHome, { recursive: true, force: true });
});

const { default: waitCommand, pollEnrollment } = await import("./wait");
const { enrollListenerPaths, withEnrollListenerLock } = await import("../../agent-intent/detach");
const { UNVERIFIED_APPROVAL } = await import("../../agent-intent/relay");

// Resolved per test: the state dir only points at the temp dir once `beforeAll` has run.
let logPath: string;
let lockPath: string;

function pendingProfile(expiresInMs = 30 * 60_000): Profile {
  return {
    profileId: "test-agent",
    environment: "production",
    publicKey: "0236cb7ebc1a324bd02abac533f7904f9579cc581c772285fecc6f5157a960b076",
    enrollmentExpiresAt: new Date(Date.now() + expiresInMs).toISOString(),
  };
}

const ENROLLED: Profile = {
  ...pendingProfile(),
  trustchainId: "app18-root",
  accountAccess: { environment: "production" },
};

/** The listener's pending line for an enrollment expiring at `expiresAt`. */
function pendingLogLine(expiresAt: unknown): string {
  return JSON.stringify({
    type: "enrollment-pending",
    profileId: "test-agent",
    enrollmentUrl: "https://agent.example.com#request=opaque",
    fingerprint: "AB12",
    expiresAt,
    keyStore: "os-keychain",
  });
}

function writeLog(lines: string[]): void {
  mkdirSync(dirname(logPath), { recursive: true });
  writeFileSync(logPath, lines.map(line => `${line}\n`).join(""));
}

function runWait(flags: { timeout?: string; output?: "human" | "json" } = {}) {
  return (
    waitCommand as unknown as {
      handler: (args: { flags: Record<string, unknown> }) => Promise<void>;
    }
  ).handler({ flags: { profile: "test-agent", timeout: "25s", ...flags } });
}

/** Runs the polling loop the handler runs, with a 10 ms interval, so polling tests do not sleep. */
function pollWait(timeoutMs = 25_000, format: "human" | "json" = "json") {
  const out = createCommandOutput(format, { command: "agent-intent wait", network: "all" });
  return out.run(() => pollEnrollment(out, "test-agent", { timeoutMs, intervalMs: 10 }));
}

/** Runs `run` to completion, returning its exit code and its single JSON output line. */
async function jsonResult(
  stdout: string[],
  run: () => Promise<void>,
): Promise<{ code: number; line: Record<string, unknown> }> {
  let code = 0;
  try {
    await run();
  } catch (e) {
    if (!(e instanceof CliProcessExitError)) throw e;
    code = e.code;
  }
  const lines = stdout.join("").trim().split("\n");
  expect(lines).toHaveLength(1);
  return { code, line: JSON.parse(lines[0]) };
}

/** Runs `wait --output json` through its handler. */
function runWaitJson(stdout: string[], flags: { timeout?: string } = {}) {
  return jsonResult(stdout, () => runWait({ ...flags, output: "json" }));
}

function pollWaitJson(stdout: string[], timeoutMs?: number) {
  return jsonResult(stdout, () => pollWait(timeoutMs));
}

describe("agent-intent wait", () => {
  let restore: () => void;
  let stdout: string[];
  let stderr: string[];

  beforeEach(() => {
    ({ logPath, lockPath } = enrollListenerPaths("test-agent"));
    expect(logPath.startsWith(stateHome)).toBe(true);
    profileReads = [pendingProfile()];
    sessionReadCalls = 0;
    onFirstSessionRead = async () => {};
    rmSync(dirname(logPath), { recursive: true, force: true });
    stdout = [];
    stderr = [];
    restore = installOutputCapture({ stdout: s => stdout.push(s), stderr: s => stderr.push(s) });
  });

  afterEach(() => restore());

  it("reports enrolled with the same envelope as enroll, exit 0", async () => {
    profileReads = [{ ...ENROLLED, keyStore: "plaintext-file" }];

    const { code, line } = await runWaitJson(stdout);

    expect(code).toBe(0);
    expect(line).toMatchObject({
      status: "success",
      command: "agent-intent wait",
      profileId: "test-agent",
      trustchainId: "app18-root",
      accountAccessEnvironment: "production",
      keyStore: "plaintext-file",
      enrolled: true,
    });
  });

  it("omits the access environment for a profile enrolled without account access", async () => {
    profileReads = [{ ...ENROLLED, accountAccess: undefined }];

    const { code, line } = await runWaitJson(stdout);

    expect(code).toBe(0);
    expect(line).toMatchObject({ enrolled: true, trustchainId: "app18-root" });
    expect(line).not.toHaveProperty("accountAccessEnvironment");
  });

  it("reports a profile with a recovery in flight as enrolled", async () => {
    profileReads = [
      { ...ENROLLED, pendingRecovery: { expiresAt: new Date(Date.now() + 60_000).toISOString() } },
    ];

    const { code, line } = await runWaitJson(stdout);

    expect(code).toBe(0);
    expect(line).toMatchObject({ enrolled: true, trustchainId: "app18-root" });
  });

  it("keeps polling a pending profile and reports enrolled once the listener saved it", async () => {
    profileReads = [pendingProfile(), ENROLLED];

    await withEnrollListenerLock("test-agent", async () => {
      const { code, line } = await pollWaitJson(stdout);

      expect(code).toBe(0);
      expect(line).toMatchObject({ enrolled: true });
    });
    expect(sessionReadCalls).toBe(2);
  });

  it("reads the lock before the session, so a listener that saves and exits in between reads enrolled", async () => {
    mkdirSync(dirname(lockPath), { recursive: true });
    const holder = Bun.spawn([process.execPath, "-e", "setInterval(() => {}, 1000)"]);
    writeFileSync(lockPath, `${holder.pid}:a1b2c3d4e5f60718`);
    // The listener saves the approval and exits after this run read its lock, before the session.
    onFirstSessionRead = async () => {
      holder.kill();
      await holder.exited;
    };
    profileReads = [pendingProfile(), ENROLLED];

    const { code, line } = await pollWaitJson(stdout);

    expect(code).toBe(0);
    expect(line).toMatchObject({ enrolled: true });
  });

  it("reports enrollment-waiting with the listener, key store and logged link at timeout, exit 0", async () => {
    const profile: Profile = { ...pendingProfile(), keyStore: "plaintext-file" };
    profileReads = [profile];
    writeLog([
      "a banner on stderr",
      JSON.stringify({
        type: "enrollment-pending",
        profileId: "test-agent",
        enrollmentUrl: "https://agent.example.com#request=opaque",
        fingerprint: "AB12",
        expiresAt: profile.enrollmentExpiresAt,
        keyStore: "plaintext-file",
      }),
    ]);

    await withEnrollListenerLock("test-agent", async () => {
      const { code, line } = await pollWaitJson(stdout, 50);

      expect(code).toBe(0);
      expect(line).toEqual({
        type: "enrollment-waiting",
        command: "agent-intent wait",
        network: "all",
        profileId: "test-agent",
        expiresAt: profile.enrollmentExpiresAt,
        fingerprint: "Ez4f ubY2 TD8k Ve",
        keyStore: "plaintext-file",
        listenerPid: process.pid,
        enrollmentUrl: "https://agent.example.com#request=opaque",
      });
    });
  });

  describe("when the listener could not verify an approval", () => {
    const unverified = {
      message: "keycloak-challenge authentication request failed with HTTP 403: blocked",
      host: "global.api.prd.ledger.com",
      hint: "Allow global.api.prd.ledger.com.",
    };
    const unverifiedLogLine = JSON.stringify({ type: "enrollment-unverified", ...unverified });

    it("reports the reason in enrollment-waiting while the listener keeps waiting", async () => {
      const profile = pendingProfile();
      profileReads = [profile];
      writeLog([pendingLogLine(profile.enrollmentExpiresAt), unverifiedLogLine]);

      await withEnrollListenerLock("test-agent", async () => {
        const { code, line } = await pollWaitJson(stdout, 50);

        expect(code).toBe(0);
        expect(line).toMatchObject({ type: "enrollment-waiting", unverified });
      });
    });

    it("tells a human the reason on stderr", async () => {
      const profile = pendingProfile();
      profileReads = [profile];
      writeLog([pendingLogLine(profile.enrollmentExpiresAt), unverifiedLogLine]);

      await withEnrollListenerLock("test-agent", () => pollWait(50, "human"));

      expect(stderr.join("")).toContain(
        `HTTP 403: blocked). ${unverified.hint} Once that is fixed`,
      );
    });

    it("reports no reason a log kept from an earlier enrollment of a reused profile id", async () => {
      writeLog([pendingLogLine("2026-01-01T00:00:00.000Z"), unverifiedLogLine]);

      await withEnrollListenerLock("test-agent", async () => {
        const { line } = await pollWaitJson(stdout, 50);

        expect(line).not.toHaveProperty("unverified");
      });
    });

    it("says an expired enrollment had an approval it could not verify", async () => {
      const profile = pendingProfile(-1_000);
      profileReads = [profile];
      writeLog([pendingLogLine(profile.enrollmentExpiresAt), unverifiedLogLine]);

      const { line } = await runWaitJson(stdout);

      expect(line).toMatchObject({
        error: {
          code: "enrollment_expired",
          message: expect.stringContaining(
            `before its approval could be verified (${unverified.message}). ${unverified.hint} Start`,
          ),
        },
      });
    });

    it("says so when only the last error of an expired enrollment has the reason", async () => {
      const profile = pendingProfile(-1_000);
      profileReads = [profile];
      const message = `Enrollment completion timed out. ${UNVERIFIED_APPROVAL}: blocked`;
      const { hint } = unverified;
      writeLog([
        pendingLogLine(profile.enrollmentExpiresAt),
        JSON.stringify({ ok: false, error: { message, hint } }),
      ]);

      const { line } = await runWaitJson(stdout);

      expect(line).toMatchObject({
        error: {
          code: "enrollment_expired",
          message: expect.stringContaining(`(last error: ${message}). ${hint} Start`),
        },
      });
    });

    it("says why the approval could not be verified when the listener was killed before logging a last error", async () => {
      const profile = pendingProfile();
      profileReads = [profile];
      writeLog([pendingLogLine(profile.enrollmentExpiresAt), unverifiedLogLine]);

      const { line } = await runWaitJson(stdout);

      expect(line).toMatchObject({
        error: {
          code: "listener_exited",
          message: expect.stringContaining(
            `(the approval could not be verified: ${unverified.message}). ${unverified.hint} Start`,
          ),
        },
      });
    });

    it("adds the hint of the listener's last error once it exited", async () => {
      const profile = pendingProfile();
      profileReads = [profile];
      const { message, hint } = unverified;
      writeLog([
        pendingLogLine(profile.enrollmentExpiresAt),
        unverifiedLogLine,
        JSON.stringify({ ok: false, error: { message, hint } }),
      ]);

      const { line } = await runWaitJson(stdout);

      expect(line).toMatchObject({
        error: {
          code: "listener_exited",
          message: expect.stringContaining(`(last error: ${message}). ${hint} Start`),
        },
      });
    });
  });

  it("omits the link from enrollment-waiting when the log no longer has it", async () => {
    await withEnrollListenerLock("test-agent", async () => {
      const { line } = await pollWaitJson(stdout, 50);

      expect(line.type).toBe("enrollment-waiting");
      expect(line).not.toHaveProperty("enrollmentUrl");
    });
  });

  it("omits a link the log kept from an earlier enrollment of a reused profile id", async () => {
    profileReads = [pendingProfile()];
    // A plain (not --detach) enroll holds the listener lock but leaves the previous log in place.
    writeLog([
      JSON.stringify({
        type: "enrollment-pending",
        profileId: "test-agent",
        enrollmentUrl: "https://agent.example.com#request=stale",
        fingerprint: "AB12",
        expiresAt: "2026-01-01T00:00:00.000Z",
        keyStore: "os-keychain",
      }),
    ]);

    await withEnrollListenerLock("test-agent", async () => {
      const { line } = await pollWaitJson(stdout, 50);

      expect(line.type).toBe("enrollment-waiting");
      expect(line).not.toHaveProperty("enrollmentUrl");
    });
  });

  it("reports enrollment-waiting with the link as soon as a listener still starting logs it", async () => {
    const profile = pendingProfile();
    profileReads = [undefined, profile];
    // The listener saves its profile and logs its pending line after this run's first poll.
    onFirstSessionRead = async () => writeLog([pendingLogLine(profile.enrollmentExpiresAt)]);

    await withEnrollListenerLock("test-agent", async () => {
      const started = Date.now();
      const { code, line } = await pollWaitJson(stdout, 60_000);

      expect(Date.now() - started).toBeLessThan(5_000);
      expect(code).toBe(0);
      expect(line).toMatchObject({
        type: "enrollment-waiting",
        expiresAt: profile.enrollmentExpiresAt,
        enrollmentUrl: "https://agent.example.com#request=opaque",
      });
    });
    expect(sessionReadCalls).toBe(2);
  });

  it("reports enrollment-waiting with the link as soon as it follows the saved profile", async () => {
    const profile = pendingProfile();
    profileReads = [profile];
    // The listener writes the session before its pending line.
    const logged = setTimeout(() => writeLog([pendingLogLine(profile.enrollmentExpiresAt)]), 50);

    await withEnrollListenerLock("test-agent", async () => {
      const started = Date.now();
      const { code, line } = await pollWaitJson(stdout, 60_000);

      expect(Date.now() - started).toBeLessThan(5_000);
      expect(code).toBe(0);
      expect(line).toMatchObject({
        type: "enrollment-waiting",
        enrollmentUrl: "https://agent.example.com#request=opaque",
      });
    });
    clearTimeout(logged);
    expect(sessionReadCalls).toBeGreaterThan(1);
  });

  it("keeps waiting until --timeout when the link was there from the start", async () => {
    const profile = pendingProfile();
    profileReads = [profile];
    writeLog([pendingLogLine(profile.enrollmentExpiresAt)]);

    await withEnrollListenerLock("test-agent", async () => {
      const started = Date.now();
      const { line } = await pollWaitJson(stdout, 100);

      expect(Date.now() - started).toBeGreaterThanOrEqual(90);
      expect(line).toMatchObject({ type: "enrollment-waiting", enrollmentUrl: expect.any(String) });
    });
  });

  it("tells a human how to keep waiting at timeout", async () => {
    await withEnrollListenerLock("test-agent", async () => {
      await runWait({ timeout: "1s" });
    });

    const text = stdout.join("");
    expect(text).toContain(`Profile "test-agent" is still pending`);
    expect(text).toContain(`(pid ${process.pid})`);
    expect(text).toContain("Public key fingerprint: Ez4f ubY2 TD8k Ve");
    expect(text).toContain("`wallet-cli agent-intent wait --profile test-agent` again");
  });

  it("fails with listener_exited and the listener's last logged error when no listener runs", async () => {
    const profile = pendingProfile();
    profileReads = [profile];
    writeLog([
      pendingLogLine(profile.enrollmentExpiresAt),
      JSON.stringify({ ok: false, error: { message: "first error" } }),
      "a crash trace",
      JSON.stringify({
        ok: false,
        error: { message: "Enrollment did not complete (relay closed)." },
      }),
    ]);

    const { code, line } = await runWaitJson(stdout);

    expect(code).toBe(1);
    expect(line).toMatchObject({
      ok: false,
      error: {
        command: "agent-intent wait",
        code: "listener_exited",
        message: expect.stringContaining(
          "(last error: Enrollment did not complete (relay closed).)",
        ),
      },
    });
  });

  it("quotes no error from a log an earlier enrollment of a reused profile id left", async () => {
    // A plain (not --detach) enroll leaves the log of an earlier --detach run in place.
    writeLog([
      pendingLogLine("2026-01-01T00:00:00.000Z"),
      JSON.stringify({ ok: false, error: { message: "stale error" } }),
    ]);

    const { code, line } = await runWaitJson(stdout);

    expect(code).toBe(1);
    expect(line).toMatchObject({ error: { code: "listener_exited" } });
    expect(line).not.toMatchObject({ error: { message: expect.stringContaining("last error") } });
  });

  it("fails with listener_exited when the lock names a dead process", async () => {
    mkdirSync(dirname(lockPath), { recursive: true });
    const dead = Bun.spawnSync([process.execPath, "-e", ""]).pid;
    writeFileSync(lockPath, `${dead}:a1b2c3d4e5f60718`);

    const { code, line } = await runWaitJson(stdout);

    expect(code).toBe(1);
    expect(line).toMatchObject({ error: { code: "listener_exited" } });
  });

  it("fails with enrollment_expired once the link expired and no listener runs", async () => {
    profileReads = [pendingProfile(-1_000)];

    const { code, line } = await runWaitJson(stdout);

    expect(code).toBe(1);
    expect(line).toMatchObject({
      error: { code: "enrollment_expired", message: expect.stringContaining("expired at") },
    });
  });

  it("keeps polling an expired link while its listener runs, and reports enrollment-waiting at --timeout", async () => {
    const profile = pendingProfile(-1_000);
    profileReads = [profile];

    await withEnrollListenerLock("test-agent", async () => {
      const started = Date.now();
      const { code, line } = await pollWaitJson(stdout, 100);

      expect(Date.now() - started).toBeGreaterThanOrEqual(90);
      expect(code).toBe(0);
      expect(line).toMatchObject({
        type: "enrollment-waiting",
        expiresAt: profile.enrollmentExpiresAt,
        listenerPid: process.pid,
      });
    });
  });

  it("fails with enrollment_expired when the lock still names a live pid long after expiry", async () => {
    // A listener killed without cleanup leaves its pid in the lock, and the OS may reuse it.
    profileReads = [pendingProfile(-2 * 60_000)];

    await withEnrollListenerLock("test-agent", async () => {
      const { code, line } = await runWaitJson(stdout);

      expect(code).toBe(1);
      expect(line).toMatchObject({ error: { code: "enrollment_expired" } });
    });
  });

  it("reports enrolled when an approval made near expiry is saved after the link expired", async () => {
    profileReads = [pendingProfile(-1_000), ENROLLED];

    await withEnrollListenerLock("test-agent", async () => {
      const { code, line } = await pollWaitJson(stdout);

      expect(code).toBe(0);
      expect(line).toMatchObject({ enrolled: true });
    });
  });

  it("keeps polling while a live listener has not saved its profile yet", async () => {
    profileReads = [undefined, undefined, ENROLLED];

    await withEnrollListenerLock("test-agent", async () => {
      const { code, line } = await pollWaitJson(stdout);

      expect(code).toBe(0);
      expect(line).toMatchObject({ enrolled: true });
    });
    expect(sessionReadCalls).toBe(3);
  });

  it("reports enrollment-waiting without expiresAt or a link at --timeout while a live listener has not saved its profile", async () => {
    profileReads = [undefined];

    await withEnrollListenerLock("test-agent", async () => {
      const started = Date.now();
      const { code, line } = await pollWaitJson(stdout, 100);

      expect(Date.now() - started).toBeGreaterThanOrEqual(90);
      expect(code).toBe(0);
      expect(line).toEqual({
        type: "enrollment-waiting",
        command: "agent-intent wait",
        network: "all",
        profileId: "test-agent",
        listenerPid: process.pid,
      });
    });
  });

  it("tells a human the listener is still starting at timeout", async () => {
    profileReads = [undefined];

    await withEnrollListenerLock("test-agent", async () => {
      await pollWait(50, "human");
    });

    const text = stdout.join("");
    expect(text).toContain("is not saved yet");
    expect(text).toContain(`(pid ${process.pid})`);
    expect(text).toContain("`wallet-cli agent-intent wait --profile test-agent` again");
  });

  it("keeps waiting for a live listener still starting after minutes, e.g. at a keychain prompt", async () => {
    profileReads = [undefined];

    await withEnrollListenerLock("test-agent", async () => {
      const takenAt = (Date.now() - 4 * 60_000) / 1000;
      utimesSync(lockPath, takenAt, takenAt);
      const { code, line } = await pollWaitJson(stdout, 50);

      expect(code).toBe(0);
      expect(line).toMatchObject({ type: "enrollment-waiting", listenerPid: process.pid });
    });
  });

  it("fails with listener_stuck when a live listener has not saved its profile within 10 minutes", async () => {
    profileReads = [undefined];

    await withEnrollListenerLock("test-agent", async () => {
      const takenAt = (Date.now() - 10 * 60_000 - 1_000) / 1000;
      utimesSync(lockPath, takenAt, takenAt);
      const { code, line } = await pollWaitJson(stdout);

      expect(code).toBe(1);
      expect(line).toMatchObject({
        error: {
          code: "listener_stuck",
          message: expect.stringContaining(
            `listener (pid ${process.pid}) has not saved it within 10 minutes`,
          ),
        },
      });
    });
  });

  it("fails with the listener's own error once it logs one and exits before saving its profile", async () => {
    mkdirSync(dirname(lockPath), { recursive: true });
    const holder = Bun.spawn([process.execPath, "-e", "setInterval(() => {}, 1000)"]);
    writeFileSync(lockPath, `${holder.pid}:a1b2c3d4e5f60718`);
    // The human denies the keychain prompt: the listener logs its error and exits after this run
    // read its lock.
    onFirstSessionRead = async () => {
      writeLog([
        "a banner on stderr",
        JSON.stringify({
          ok: false,
          error: { code: "keychain_unavailable", message: "The OS keychain refused the write." },
        }),
      ]);
      holder.kill();
      await holder.exited;
    };
    profileReads = [undefined];

    const { code, line } = await pollWaitJson(stdout);

    expect(code).toBe(1);
    expect(line).toMatchObject({
      error: {
        code: "keychain_unavailable",
        message: `The OS keychain refused the write. Log: ${logPath}.`,
      },
    });
    expect(sessionReadCalls).toBe(2);
  });

  it("fails with listener_exited when the listener logged an error without a code before saving its profile", async () => {
    writeLog([JSON.stringify({ ok: false, error: { message: "Could not write the key file." } })]);
    profileReads = [undefined];

    const { code, line } = await runWaitJson(stdout);

    expect(code).toBe(1);
    expect(line).toMatchObject({
      error: {
        code: "listener_exited",
        message: `Could not write the key file. Log: ${logPath}.`,
      },
    });
  });

  it("fails with profile_not_found once a listener exits before saving its profile without logging an error", async () => {
    mkdirSync(dirname(lockPath), { recursive: true });
    const holder = Bun.spawn([process.execPath, "-e", "setInterval(() => {}, 1000)"]);
    writeFileSync(lockPath, `${holder.pid}:a1b2c3d4e5f60718`);
    // The listener is killed after this run read its lock.
    onFirstSessionRead = async () => {
      holder.kill();
      await holder.exited;
    };
    profileReads = [undefined];

    const { code, line } = await pollWaitJson(stdout);

    expect(code).toBe(1);
    expect(line).toMatchObject({ error: { code: "profile_not_found" } });
    expect(line).not.toMatchObject({ error: { message: expect.stringContaining("not saved") } });
    expect(sessionReadCalls).toBe(2);
  });

  it("fails with profile_not_found when the log has an error after a pending line", async () => {
    // A profile removed after its enrollment: the error is about that enrollment, not a startup.
    writeLog([
      pendingLogLine("2026-01-01T00:00:00.000Z"),
      JSON.stringify({ ok: false, error: { code: "some_code", message: "boom" } }),
    ]);
    profileReads = [undefined];

    const { code, line } = await runWaitJson(stdout);

    expect(code).toBe(1);
    expect(line).toMatchObject({ error: { code: "profile_not_found" } });
  });

  it("fails with profile_not_found for an unknown profile with no listener", async () => {
    profileReads = [undefined];

    const { code, line } = await runWaitJson(stdout);

    expect(code).toBe(1);
    expect(line).toMatchObject({
      error: { code: "profile_not_found", message: expect.stringContaining('"test-agent"') },
    });
  });

  it("rejects an invalid --timeout", async () => {
    await expect(runWait({ timeout: "soon" })).rejects.toThrow(/--timeout "soon" is invalid/);
  });
});
