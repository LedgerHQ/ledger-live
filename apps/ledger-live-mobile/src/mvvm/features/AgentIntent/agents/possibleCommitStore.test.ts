import type { PossibleCommit } from "@features/platform-agent-intent";
import storage from "LLM/storage";
import { possibleCommitStore } from "./possibleCommitStore";

const AGENT_KEY = `03${"ab".repeat(32)}`;
const OTHER_AGENT_KEY = `02${"cd".repeat(32)}`;
const KEPT = "2099-01-01T00:00:00.000Z";
const PAST = "2000-01-01T00:00:00.000Z";

const commit = (overrides: Partial<PossibleCommit> = {}): PossibleCommit => ({
  attempt: "attempt-1",
  signature: "request-1",
  agentKey: AGENT_KEY,
  trustchainId: "root-1",
  keepUntil: KEPT,
  ...overrides,
});

describe("possibleCommitStore", () => {
  beforeEach(async () => {
    await storage.deleteAll();
  });

  it("should know an agent through its record, on its trustchain and on any trustchain", async () => {
    await possibleCommitStore.mark(commit());

    expect(await possibleCommitStore.hasForAgent(AGENT_KEY, "root-1")).toBe(true);
    expect(await possibleCommitStore.hasForAgent(AGENT_KEY)).toBe(true);
    expect(await possibleCommitStore.hasForAgent(AGENT_KEY, "root-2")).toBe(false);
    expect(await possibleCommitStore.hasForAgent(OTHER_AGENT_KEY)).toBe(false);
  });

  it("should ignore a record past its keepUntil", async () => {
    await possibleCommitStore.mark(commit({ keepUntil: PAST }));

    expect(await possibleCommitStore.hasForAgent(AGENT_KEY)).toBe(false);
  });

  it("should write an attempt over its earlier record", async () => {
    await possibleCommitStore.mark(commit({ accountAccess: true }));
    await possibleCommitStore.mark(commit({ accountAccess: false }));

    expect(await possibleCommitStore.hasAccountAccessForAgent(AGENT_KEY, "root-1")).toBe(false);
  });

  it("should forget only the given attempt", async () => {
    await possibleCommitStore.mark(commit());
    await possibleCommitStore.mark(commit({ attempt: "attempt-2", trustchainId: "root-2" }));

    await possibleCommitStore.forget("attempt-1");

    expect(await possibleCommitStore.hasForAgent(AGENT_KEY, "root-1")).toBe(false);
    expect(await possibleCommitStore.hasForAgent(AGENT_KEY, "root-2")).toBe(true);
  });

  it("should know account access only from a record with it on that trustchain", async () => {
    await possibleCommitStore.mark(commit({ accountAccess: true }));

    expect(await possibleCommitStore.hasAccountAccessForAgent(AGENT_KEY, "root-1")).toBe(true);
    expect(await possibleCommitStore.hasAccountAccessForAgent(AGENT_KEY, "root-2")).toBe(false);
  });

  it("should tell an App-18 record whose stream the listing does not show", async () => {
    await possibleCommitStore.mark(commit({ streamPath: "m/0'/16'/1'" }));
    await possibleCommitStore.mark(commit({ attempt: "attempt-2", accountAccess: true }));

    expect(
      await possibleCommitStore.hasUnlistedStreamForAgent(AGENT_KEY, "root-1", ["m/0'/16'/1'"]),
    ).toBe(false);
    expect(await possibleCommitStore.hasUnlistedStreamForAgent(AGENT_KEY, "root-1", [])).toBe(true);
  });

  it("should tell an App-18 record without a stream as unlisted", async () => {
    await possibleCommitStore.mark(commit());

    expect(
      await possibleCommitStore.hasUnlistedStreamForAgent(AGENT_KEY, "root-1", ["m/0'/16'/1'"]),
    ).toBe(true);
  });

  it("should forget every record of the agent on one trustchain", async () => {
    await possibleCommitStore.mark(commit());
    await possibleCommitStore.mark(commit({ attempt: "attempt-2" }));
    await possibleCommitStore.mark(commit({ attempt: "attempt-3", trustchainId: "root-2" }));
    await possibleCommitStore.mark(commit({ attempt: "attempt-4", agentKey: OTHER_AGENT_KEY }));

    await possibleCommitStore.forgetAgent(AGENT_KEY, "root-1");

    expect(await possibleCommitStore.hasForAgent(AGENT_KEY, "root-1")).toBe(false);
    expect(await possibleCommitStore.hasForAgent(AGENT_KEY, "root-2")).toBe(true);
    expect(await possibleCommitStore.hasForAgent(OTHER_AGENT_KEY, "root-1")).toBe(true);
  });

  it("should keep every record of concurrent writes", async () => {
    await Promise.all([
      possibleCommitStore.mark(commit({ attempt: "attempt-1" })),
      possibleCommitStore.mark(commit({ attempt: "attempt-2", trustchainId: "root-2" })),
    ]);

    expect(await possibleCommitStore.hasForAgent(AGENT_KEY, "root-1")).toBe(true);
    expect(await possibleCommitStore.hasForAgent(AGENT_KEY, "root-2")).toBe(true);
  });

  it("should read unreadable stored records as none", async () => {
    await storage.save("agentIntentPossibleCommits", [{ attempt: 1 }, "x"]);

    expect(await possibleCommitStore.hasForAgent(AGENT_KEY)).toBe(false);
  });
});
