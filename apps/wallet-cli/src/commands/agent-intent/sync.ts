import { defineCommand, option } from "@bunli/core";
import { z } from "zod";
import type { MemberCredentials, Trustchain } from "@ledgerhq/ledger-key-ring-protocol/types";
import { Session, withSessionLock, type AgentIntentProfileMeta } from "../../session/session-store";
import { loadProfileIdentity } from "../../agent-intent/profile-identity";
import { createAgentLedgerSyncSdk } from "../../key-ring/lkrp-sdk";
import { APP_16_PATH_RE } from "../../agent-intent/completion-auth";
import { isTrustchainEjected } from "../../agent-intent/ledger-sync-access";
import { PROFILE_ID_RE, PROFILE_ID_MESSAGE } from "../../agent-intent/profile-format";
import {
  pullSyncedAccounts,
  mergeSyncedAccounts,
  ledgerSyncSupport,
  type LedgerSyncImportReport,
  type PullResult,
} from "../../ledger-sync/cloud-sync-accounts";
import { outputOption, resolveOutputFormat } from "../inputs";
import { createCommandOutput, type CommandOutput } from "../../output";
import { writeStderr } from "../../shared/ui";

type AccountAccess = NonNullable<AgentIntentProfileMeta["accountAccess"]>;
type EnrolledProfile = AgentIntentProfileMeta & { accountAccess: AccountAccess };

const EMPTY_REPORT: LedgerSyncImportReport = {
  imported: [],
  unchanged: [],
  skipped: [],
  invalid: [],
};

function requireEnrolledProfile(session: Session, profileId: string): EnrolledProfile {
  const profile = session.getAgentIntentProfile(profileId);
  if (!profile) {
    throw new Error(`No Agent Intent profile named "${profileId}".`);
  }
  const { accountAccess } = profile;
  if (!accountAccess && profile.trustchainId) {
    throw new Error(
      `Agent Intent profile "${profileId}" was enrolled without Ledger Sync account access, so ` +
        "it has no accounts to import — propose from an address the human names " +
        "(`agent-intent send --from <address>`, `agent-intent swap --sender <address>`), or " +
        "enroll a new profile that shares account access.",
    );
  }
  if (!accountAccess) {
    throw new Error(
      `Agent Intent profile "${profileId}" has no Ledger Sync access yet — complete its ` +
        "`agent-intent enroll` approval first.",
    );
  }
  return { ...profile, accountAccess };
}

async function requireAgentCredentials(profile: EnrolledProfile): Promise<MemberCredentials> {
  const identity = await loadProfileIdentity(profile);
  return { pubkey: profile.publicKey, privatekey: identity.exportSecretKey() };
}

function toEjectedError(profile: EnrolledProfile, e: unknown): unknown {
  if (!isTrustchainEjected(e)) return e;
  return new Error(
    `Agent "${profile.profileId}" no longer has Ledger Sync access (it was removed from the ` +
      "Ledger Sync group). Nothing was changed.",
    { cause: e },
  );
}

async function restoreAgentTrustchain(
  out: CommandOutput,
  sdk: ReturnType<typeof createAgentLedgerSyncSdk>,
  profile: EnrolledProfile,
  credentials: MemberCredentials,
): Promise<Trustchain> {
  const { trustchainId, applicationPath } = profile.accountAccess;
  const spin = out.spin("Restoring Ledger Sync key…");
  let restored: Trustchain;
  try {
    restored = await sdk.restoreTrustchain(
      { rootId: trustchainId, applicationPath, walletSyncEncryptionKey: "" },
      credentials,
    );
  } catch (e) {
    spin?.error("Restore failed");
    throw toEjectedError(profile, e);
  }
  if (restored.rootId !== trustchainId || !APP_16_PATH_RE.test(restored.applicationPath)) {
    spin?.error("Restore failed");
    throw new Error("Restored Ledger Sync trustchain does not match the profile's account access.");
  }
  spin?.success("Ledger Sync key ready");
  return restored;
}

function sameAccess(a: AccountAccess | undefined, b: AccountAccess): boolean {
  return (
    a?.environment === b.environment &&
    a.trustchainId === b.trustchainId &&
    a.applicationPath === b.applicationPath
  );
}

function isUnchanged(
  current: AgentIntentProfileMeta | undefined,
  profile: EnrolledProfile,
  expected: AccountAccess,
): boolean {
  return current?.publicKey === profile.publicKey && sameAccess(current.accountAccess, expected);
}

// The cached version belongs to the previous stream, so it is dropped along with it.
function persistRotation(profile: EnrolledProfile, rotated: AccountAccess): Promise<void> {
  writeStderr("⚠ Ledger Sync key rotated since enrollment — syncing with the current key.\n");
  return withSessionLock(async () => {
    const fresh = await Session.read();
    const current = fresh.getAgentIntentProfile(profile.profileId);
    if (!isUnchanged(current, profile, profile.accountAccess)) return;
    fresh.updateAgentIntentProfile(profile.profileId, {
      accountAccess: rotated,
      ledgerSyncVersion: undefined,
    });
    fresh.write();
  });
}

// Merged against a fresh read: the restore and pull were network round-trips, so writing the
// initial read would clobber whatever another command saved in the meantime.
function mergeUnderLock(
  pulled: Extract<PullResult, { status: "new-data" } | { status: "deleted" }>,
  profile: EnrolledProfile,
  expected: AccountAccess,
  cachedVersion: number | undefined,
  support: string,
): Promise<LedgerSyncImportReport> {
  return withSessionLock(async () => {
    const fresh = await Session.read();
    const current = fresh.getAgentIntentProfile(profile.profileId);
    if (!isUnchanged(current, profile, expected)) {
      throw new Error(
        `Agent Intent profile "${profile.profileId}" changed while this sync was running — ` +
          "nothing was saved. Re-run `wallet-cli agent-intent sync`.",
      );
    }
    // A concurrent sync already cached a result; this possibly older pull must not override it.
    const versionMoved = current?.ledgerSyncVersion !== cachedVersion;
    if (pulled.status === "deleted") {
      if (versionMoved) return EMPTY_REPORT;
      fresh.updateAgentIntentProfile(profile.profileId, { ledgerSyncVersion: undefined });
      fresh.write();
      return EMPTY_REPORT;
    }
    const merged = mergeSyncedAccounts(fresh, pulled.accounts);
    // An invalid entry must come back on the next sync, so neither version nor support is cached.
    if (merged.invalid.length === 0 && !versionMoved) {
      fresh.updateAgentIntentProfile(profile.profileId, {
        ledgerSyncVersion: pulled.version,
        ledgerSyncSupport: support,
      });
    }
    fresh.write();
    return merged;
  });
}

export default defineCommand({
  name: "sync",
  description:
    "Import the Ledger Sync accounts an enrolled agent was granted, using the agent's own key " +
    "(no device). Additive and idempotent — never deletes a session entry.",
  options: {
    profile: option(z.string().regex(PROFILE_ID_RE, PROFILE_ID_MESSAGE), {
      description: "Local profile id of an enrolled agent.",
    }),
    output: outputOption,
  },
  handler: async ({ flags }) => {
    const out = createCommandOutput(resolveOutputFormat(flags.output), {
      command: "agent-intent sync",
      network: "all",
      account: flags.profile,
    });
    await out.run(async () => {
      const profile = requireEnrolledProfile(await Session.read(), flags.profile);
      const credentials = await requireAgentCredentials(profile);
      const sdk = createAgentLedgerSyncSdk(profile.accountAccess.environment);

      const restored = await restoreAgentTrustchain(out, sdk, profile, credentials);
      const rotated = restored.applicationPath !== profile.accountAccess.applicationPath;
      const expected = { ...profile.accountAccess, applicationPath: restored.applicationPath };
      const cachedVersion = rotated ? undefined : profile.ledgerSyncVersion;
      const support = ledgerSyncSupport();
      // Skipped accounts don't block the cached version, so re-pull them when support changes.
      const pulledFromVersion = profile.ledgerSyncSupport === support ? cachedVersion : undefined;

      const pullSpin = out.spin("Pulling synchronized accounts…");
      let pulled: PullResult;
      try {
        pulled = await pullSyncedAccounts(
          restored,
          credentials,
          sdk,
          profile.accountAccess.environment,
          () => pulledFromVersion,
        );
      } catch (e) {
        pullSpin?.error("Pull failed");
        throw toEjectedError(profile, e);
      }
      pullSpin?.stop();
      if (rotated) await persistRotation(profile, expected);

      // Without a version, CloudSyncSDK.pull() ignores the `no-data` of a deleted document.
      const deletedOnForcedPull =
        pulled.status === "up-to-date" &&
        pulledFromVersion === undefined &&
        cachedVersion !== undefined;
      if (deletedOnForcedPull) {
        out.agentIntentSync(
          await mergeUnderLock({ status: "deleted" }, profile, expected, cachedVersion, support),
        );
      } else if (pulled.status === "up-to-date") {
        out.agentIntentSync(EMPTY_REPORT);
      } else if (pulled.status === "malformed") {
        out.agentIntentSync({
          ...EMPTY_REPORT,
          invalid: [{ status: "invalid", id: "<account list>", reason: pulled.reason }],
        });
      } else {
        out.agentIntentSync(
          await mergeUnderLock(pulled, profile, expected, cachedVersion, support),
        );
      }
    });
  },
});
