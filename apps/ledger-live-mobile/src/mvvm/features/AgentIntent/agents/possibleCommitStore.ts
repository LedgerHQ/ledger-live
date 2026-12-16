import { atomicQueue } from "@ledgerhq/live-common/promise";
import type { PossibleCommit, PossibleCommitStorePort } from "@features/platform-agent-intent";
import storage from "LLM/storage";

const POSSIBLE_COMMITS_KEY = "agentIntentPossibleCommits";

const REQUIRED_TEXT_FIELDS = ["attempt", "signature", "agentKey", "trustchainId", "keepUntil"];

const isOptionalOfType = (value: unknown, type: "boolean" | "string") =>
  value === undefined || typeof value === type;

const isPossibleCommit = (value: unknown): value is PossibleCommit =>
  typeof value === "object" &&
  value !== null &&
  REQUIRED_TEXT_FIELDS.every(field => typeof Reflect.get(value, field) === "string") &&
  isOptionalOfType(Reflect.get(value, "accountAccess"), "boolean") &&
  isOptionalOfType(Reflect.get(value, "streamPath"), "string");

const isKept = ({ keepUntil }: PossibleCommit) => Date.parse(keepUntil) > Date.now();

async function readKeptCommits(): Promise<PossibleCommit[]> {
  const stored = await storage.get(POSSIBLE_COMMITS_KEY);
  return Array.isArray(stored) ? stored.filter(isPossibleCommit).filter(isKept) : [];
}

const updateCommits = atomicQueue(
  async (change: (commits: PossibleCommit[]) => PossibleCommit[]): Promise<void> => {
    await storage.save(POSSIBLE_COMMITS_KEY, change(await readKeptCommits()));
  },
);

const isOfAgent = (commit: PossibleCommit, agentKey: string, trustchainId?: string) =>
  commit.agentKey === agentKey &&
  (trustchainId === undefined || commit.trustchainId === trustchainId);

export const possibleCommitStore: PossibleCommitStorePort = {
  mark: commit =>
    updateCommits(commits => [
      ...commits.filter(({ attempt }) => attempt !== commit.attempt),
      commit,
    ]),
  forget: attempt => updateCommits(commits => commits.filter(commit => commit.attempt !== attempt)),
  hasForAgent: async (agentKey, trustchainId) =>
    (await readKeptCommits()).some(commit => isOfAgent(commit, agentKey, trustchainId)),
  hasAccountAccessForAgent: async (agentKey, trustchainId) =>
    (await readKeptCommits()).some(
      commit => isOfAgent(commit, agentKey, trustchainId) && commit.accountAccess === true,
    ),
  hasUnlistedStreamForAgent: async (agentKey, trustchainId, listedStreamPaths) =>
    (await readKeptCommits()).some(
      commit =>
        isOfAgent(commit, agentKey, trustchainId) &&
        commit.accountAccess !== true &&
        (commit.streamPath === undefined || !listedStreamPaths.includes(commit.streamPath)),
    ),
  forgetAgent: (agentKey, trustchainId) =>
    updateCommits(commits => commits.filter(commit => !isOfAgent(commit, agentKey, trustchainId))),
};
