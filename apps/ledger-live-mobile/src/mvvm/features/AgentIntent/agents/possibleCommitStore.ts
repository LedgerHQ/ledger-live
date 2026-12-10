import { atomicQueue } from "@ledgerhq/live-common/promise";
import type { PossibleCommit, PossibleCommitStorePort } from "@features/platform-agent-intent";
import storage from "LLM/storage";

const POSSIBLE_COMMITS_KEY = "agentIntentPossibleCommits";

const isPossibleCommit = (value: unknown): value is PossibleCommit =>
  typeof value === "object" &&
  value !== null &&
  ["signature", "agentKey", "trustchainId", "expiresAt"].every(
    field => typeof Reflect.get(value, field) === "string",
  );

const isUnexpired = ({ expiresAt }: PossibleCommit) => Date.parse(expiresAt) > Date.now();

const isSameKey = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

async function readCommits(): Promise<PossibleCommit[]> {
  const stored = await storage.get(POSSIBLE_COMMITS_KEY);
  return Array.isArray(stored) ? stored.filter(isPossibleCommit) : [];
}

const updateCommits = atomicQueue(
  async (change: (commits: PossibleCommit[]) => PossibleCommit[]): Promise<void> => {
    await storage.save(POSSIBLE_COMMITS_KEY, change(await readCommits()));
  },
);

const isOther = (signature: string, trustchainId: string) => (commit: PossibleCommit) =>
  commit.signature !== signature || commit.trustchainId !== trustchainId;

export const possibleCommitStore: PossibleCommitStorePort = {
  mark: commit =>
    updateCommits(commits => [
      ...commits.filter(isUnexpired).filter(isOther(commit.signature, commit.trustchainId)),
      commit,
    ]),
  has: async (signature, trustchainId) =>
    (await readCommits()).some(
      commit =>
        commit.signature === signature &&
        (trustchainId === undefined || commit.trustchainId === trustchainId),
    ),
  hasForAgent: async agentKey =>
    (await readCommits()).some(
      commit => isUnexpired(commit) && isSameKey(commit.agentKey, agentKey),
    ),
  forget: (signature, trustchainId) =>
    updateCommits(commits => commits.filter(isOther(signature, trustchainId))),
};
