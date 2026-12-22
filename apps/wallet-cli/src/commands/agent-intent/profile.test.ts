import "../../live-common-setup";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "bun:test";
import { AgentIntentHttpError, type AgentProfileRecord } from "@ledgerhq/agent-intent-sdk";
import { installOutputCapture } from "../../shared/ui";
import {
  activateAgentIntentMocks,
  deactivateAgentIntentMocks,
  realAgentIntentSdk,
} from "./__test-helpers__/agent-intent-mocks";

const agent = realAgentIntentSdk.createSoftwareAgentIdentity();
const SECRET_KEY = agent.exportSecretKey();

const enrolledProfile = {
  profileId: "bot",
  displayName: "Portfolio Agent",
  description: "Analyzes a portfolio and proposes transactions.",
  source: "openclaw",
  environment: "staging",
  bffBaseUrl: "https://global.api.stg.ledger-test.com/agent-intent",
  publicKey: agent.publicKey,
  keyStore: "os-keychain",
  trustchainId: "tc-1",
  enrollmentExpiresAt: new Date(Date.now() + 60_000).toISOString(),
  createdAt: new Date().toISOString(),
};

function saved(profile: Partial<AgentProfileRecord["profile"]> = {}): AgentProfileRecord {
  return {
    agentPubkey: agent.publicKey,
    profile: {
      name: "Rebalancer",
      description: "Rebalances weekly.",
      source: "openclaw",
      iconRef: "agent-mark:v1:2:1",
      ...profile,
    },
    createdAt: "2026-12-21T10:00:00Z",
    updatedAt: "2026-12-21T10:05:00Z",
  };
}

let profiles: Record<string, Record<string, unknown>>;
let ownProfile: () => Promise<AgentProfileRecord | undefined>;
let writes: number;
let sessionReads: number;
// Replaces the profile the read under the session lock sees, as another command would.
let profileUnderLock: Record<string, unknown> | undefined | null;
let failWrite: Error | undefined;
let stdout: string[];
let stderr: string[];

beforeAll(() =>
  activateAgentIntentMocks({
    noopSessionLock: true,
    sessionRead: async () => ({
      getAgentIntentProfile: (id: string) =>
        ++sessionReads > 1 && profileUnderLock !== null ? profileUnderLock : profiles[id],
      updateAgentIntentProfile: (id: string, patch: Record<string, unknown>) => {
        profiles[id] = { ...profiles[id], ...patch };
        return profiles[id];
      },
      write: () => {
        if (failWrite) throw failWrite;
        writes++;
      },
    }),
    keychain: { loadAgentIntentSecretKey: async () => SECRET_KEY },
    sdk: {
      createAgentIntentClient: () => ({
        publicKey: agent.publicKey,
        getOwnProfile: () => ownProfile(),
      }),
    },
  }),
);
afterAll(() => deactivateAgentIntentMocks());

const { default: profileCommand } = await import("./profile");

type ProfileFlags = { profile: string; output?: "human" | "json" };

function runProfile(overrides: Partial<ProfileFlags> = {}) {
  const flags: ProfileFlags = { profile: "bot", ...overrides };
  return (
    profileCommand as unknown as { handler: (a: { flags: ProfileFlags }) => Promise<void> }
  ).handler({ flags });
}

function jsonResult(): Record<string, unknown> {
  return JSON.parse(stdout.join("").trim().split("\n").at(-1) ?? "{}");
}

describe("agent-intent profile", () => {
  let restore: () => void;

  beforeEach(() => {
    profiles = { bot: { ...enrolledProfile } };
    ownProfile = async () => saved();
    writes = 0;
    sessionReads = 0;
    profileUnderLock = null;
    failWrite = undefined;
    stdout = [];
    stderr = [];
    restore = installOutputCapture({
      stdout: chunk => stdout.push(chunk),
      stderr: chunk => stderr.push(chunk),
    });
  });

  afterEach(() => restore());

  it("reports the name and description the human saved, and keeps them locally", async () => {
    await runProfile({ output: "json" });

    expect(jsonResult()).toMatchObject({
      status: "success",
      command: "agent-intent profile",
      profileId: "bot",
      savedProfile: {
        name: "Rebalancer",
        description: "Rebalances weekly.",
        source: "openclaw",
        iconRef: "agent-mark:v1:2:1",
        updatedAt: "2026-12-21T10:05:00Z",
      },
      savedLocally: true,
    });
    expect(profiles.bot).toMatchObject({
      displayName: "Rebalancer",
      description: "Rebalances weekly.",
    });
    expect(writes).toBe(1);
  });

  it("prints the saved profile as labeled lines", async () => {
    await runProfile();

    const text = stdout.join("");
    expect(text).toContain("Name:        Rebalancer");
    expect(text).toContain("Description: Rebalances weekly.");
    expect(text).toContain("Image:       agent-mark:v1:2:1");
  });

  it("writes nothing when the local profile already matches", async () => {
    ownProfile = async () =>
      saved({ name: enrolledProfile.displayName, description: enrolledProfile.description });

    await runProfile({ output: "json" });

    expect(jsonResult()).toMatchObject({ savedLocally: true });
    expect(writes).toBe(0);
  });

  it("reports null and keeps the link's name while the human has saved no profile", async () => {
    ownProfile = async () => undefined;

    await runProfile({ output: "json" });
    expect(jsonResult()).toMatchObject({
      profileId: "bot",
      savedProfile: null,
      savedLocally: false,
    });

    stdout = [];
    await runProfile();
    expect(stdout.join("")).toContain(
      `No profile is saved for "bot" yet; its name is still "Portfolio Agent"`,
    );
    expect(profiles.bot).toMatchObject({ displayName: "Portfolio Agent" });
    expect(writes).toBe(0);
  });

  it.each([
    ["a name over 80 characters", { name: "x".repeat(81) }],
    ["a description over 280 characters", { description: "x".repeat(281) }],
    ["a blank name, which `recover` can't put in its link", { name: "   " }],
    ["a blank description", { description: " \n " }],
    ["a name with control characters", { name: "Rebal\u001b[31mancer" }],
    ["a name on two lines", { name: "Rebal\nancer" }],
    ["a description with an escape sequence", { description: "Weekly \u001b]0;x\u0007" }],
  ])("reports but doesn't keep %s", async (_case, profile) => {
    ownProfile = async () => saved(profile);

    await runProfile({ output: "json" });
    expect(jsonResult()).toMatchObject({ savedProfile: profile, savedLocally: false });
    expect(profiles.bot).toMatchObject({ displayName: "Portfolio Agent" });
    expect(writes).toBe(0);

    stdout = [];
    await runProfile();
    const text = stdout.join("");
    expect(text).not.toContain("\u001b");
    expect(text).toContain('Not kept locally: `list` and `show` still name it "Portfolio Agent".');
  });

  it("keeps a description on several lines, and prints it on one", async () => {
    ownProfile = async () => saved({ description: "Rebalances weekly.\nAsks first.\tAlways." });

    await runProfile({ output: "json" });
    expect(jsonResult()).toMatchObject({ savedLocally: true });
    expect(profiles.bot).toMatchObject({ description: "Rebalances weekly.\nAsks first.\tAlways." });

    stdout = [];
    await runProfile();
    expect(stdout.join("")).toContain("Description: Rebalances weekly. Asks first. Always.");
  });

  it.each([
    ["deleted", undefined],
    ["replaced by another agent's", { ...enrolledProfile, publicKey: "02" + "ab".repeat(32) }],
  ])("doesn't keep the saved values when the profile was %s meanwhile", async (_case, later) => {
    profileUnderLock = later;

    await runProfile({ output: "json" });

    expect(jsonResult()).toMatchObject({
      savedProfile: { name: "Rebalancer" },
      savedLocally: false,
    });
    expect(writes).toBe(0);
  });

  it("still reports the saved profile when the local copy can't be written", async () => {
    failWrite = new Error("session lock timed out");

    await runProfile({ output: "json" });

    expect(jsonResult()).toMatchObject({
      status: "success",
      savedProfile: { name: "Rebalancer" },
      savedLocally: false,
    });
    expect(stderr.join("")).toContain("Could not keep the saved name and description locally");
  });

  it("says the service couldn't be reached on a network failure, not to look for an intent", async () => {
    ownProfile = async () => {
      throw new Error("connect ECONNREFUSED Bearer abc.def.ghi");
    };

    const error = (await runProfile().catch((cause: unknown) => cause)) as Error;
    expect(error.message).toMatch(/Could not reach the Agent Intent service/);
    expect(error.message).not.toContain("intent in the Agent Intent frontend");
    expect(error.message).not.toContain("abc.def.ghi");
  });

  it.each([
    [403, "unexpected_caller", /doesn't let agents read their profile yet/],
    [403, "not_a_member", /not an active agent on its Trustchain/],
    [401, "token_expired", /Authentication with the Agent Intent service failed/],
    [429, undefined, /rate-limiting requests/],
    [503, undefined, /HTTP 503.*Re-run the command later/],
    [400, undefined, /rejected the profile read \(HTTP 400/],
  ])("turns HTTP %d %s into an actionable error", async (status, type, message) => {
    ownProfile = async () => {
      throw new AgentIntentHttpError("detail", status, type);
    };

    await expect(runProfile()).rejects.toThrow(message);
    expect(writes).toBe(0);
  });

  it("points an agent on an older service to the link's name, without suggesting to re-enroll", async () => {
    ownProfile = async () => {
      throw new AgentIntentHttpError("detail", 403, "unexpected_caller");
    };

    const error = (await runProfile().catch((cause: unknown) => cause)) as Error;
    expect(error.message).toContain("agent-intent show --profile bot");
    expect(error.message).not.toContain("Re-enroll");
  });

  it("refuses a profile that isn't enrolled yet, before any request", async () => {
    profiles = { bot: { ...enrolledProfile, trustchainId: undefined } };
    let requested = false;
    ownProfile = async () => {
      requested = true;
      return saved();
    };

    await expect(runProfile()).rejects.toThrow(/is not enrolled yet/);
    expect(requested).toBe(false);
  });
});
