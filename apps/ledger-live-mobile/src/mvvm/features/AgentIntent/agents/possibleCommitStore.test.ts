import storage from "LLM/storage";
import { possibleCommitStore } from "./possibleCommitStore";

const AGENT_KEY = `03${"ab".repeat(32)}`;
const UNEXPIRED = "2099-01-01T00:00:00.000Z";
const EXPIRED = "2000-01-01T00:00:00.000Z";

const commit = (overrides: Partial<Parameters<typeof possibleCommitStore.mark>[0]> = {}) => ({
  signature: "request-1",
  agentKey: AGENT_KEY,
  trustchainId: "root-1",
  expiresAt: UNEXPIRED,
  ...overrides,
});

describe("possibleCommitStore", () => {
  beforeEach(async () => {
    await storage.deleteAll();
  });

  it("should know a marked request on its trustchain and on any trustchain", async () => {
    await possibleCommitStore.mark(commit());

    expect(await possibleCommitStore.has("request-1", "root-1")).toBe(true);
    expect(await possibleCommitStore.has("request-1")).toBe(true);
    expect(await possibleCommitStore.has("request-1", "root-2")).toBe(false);
    expect(await possibleCommitStore.has("request-2")).toBe(false);
  });

  it("should forget a request on one trustchain only", async () => {
    await possibleCommitStore.mark(commit());
    await possibleCommitStore.mark(commit({ trustchainId: "root-2" }));

    await possibleCommitStore.forget("request-1", "root-1");

    expect(await possibleCommitStore.has("request-1", "root-1")).toBe(false);
    expect(await possibleCommitStore.has("request-1", "root-2")).toBe(true);
  });

  it("should know an agent only through an unexpired mark, whatever the key's case", async () => {
    await possibleCommitStore.mark(commit({ expiresAt: EXPIRED }));
    expect(await possibleCommitStore.hasForAgent(AGENT_KEY)).toBe(false);

    await possibleCommitStore.mark(commit({ signature: "request-2" }));
    expect(await possibleCommitStore.hasForAgent(AGENT_KEY.toUpperCase())).toBe(true);
  });

  it("should keep every mark of concurrent writes", async () => {
    await Promise.all([
      possibleCommitStore.mark(commit({ signature: "request-1" })),
      possibleCommitStore.mark(commit({ signature: "request-2" })),
    ]);

    expect(await possibleCommitStore.has("request-1")).toBe(true);
    expect(await possibleCommitStore.has("request-2")).toBe(true);
  });

  it("should read unreadable stored marks as none", async () => {
    await storage.save("agentIntentPossibleCommits", [{ signature: 1 }, "x"]);

    expect(await possibleCommitStore.has("request-1")).toBe(false);
  });
});
