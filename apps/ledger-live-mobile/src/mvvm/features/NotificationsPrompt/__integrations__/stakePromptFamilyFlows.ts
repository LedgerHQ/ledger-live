import fs from "fs";
import path from "path";
import type { ComponentType } from "react";
import type { MobileFamilyFlowExport, StakePromptCase } from "./stakePromptFixtures";

type MobileFamilyFlow = {
  component: ComponentType;
};

const familyModuleNameByAccountKey: Record<StakePromptCase["accountKey"], string> = {
  aleo: "aleo",
  cardano: "cardano",
  celo: "celo",
  cosmos: "cosmos",
  ethereum: "evm",
  hedera: "hedera",
  internetComputer: "internet_computer",
  mina: "mina",
  multiversx: "multiversx",
  near: "near",
  polkadot: "polkadot",
  solana: "solana",
  stacks: "stacks",
  sui: "sui",
  tezos: "tezos",
};

const stakePromptFlowNamePattern =
  /(Activate|Bond|ClaimRewards|Delegation|Lock|Nominate|Rebond|Redelegation|Registration|Revoke|SimpleOperation|Staking|Unbond|Undelegation|Undelegate|Unlock|Unstaking|Vote|Withdraw|Withdrawing)Flow$/;

const nonStakePromptFlowExports = new Set<MobileFamilyFlowExport>([
  "CardanoVoteDelegationFlow",
  "TronVoteFlow",
]);

const hasComponent = (familyExport: unknown): familyExport is MobileFamilyFlow => {
  const component = (familyExport as { component?: unknown } | null)?.component;
  return component !== null && (typeof component === "function" || typeof component === "object");
};

export const getMobileFamilyFlow = (stakePromptCase: StakePromptCase): MobileFamilyFlow => {
  const moduleName = familyModuleNameByAccountKey[stakePromptCase.accountKey];
  // Load only the family module under test instead of the full ~/families barrel.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const familyModule = require(`~/families/${moduleName}`) as Record<string, unknown>;
  const familyExport = familyModule[stakePromptCase.familyExportKey];

  if (!hasComponent(familyExport)) {
    throw new Error(`${stakePromptCase.familyExportKey} is not a registered mobile family flow`);
  }

  return familyExport;
};

const familiesDir = path.resolve(__dirname, "../../../../families");

const readFamilyIndexExports = (familyDir: string): string[] => {
  const indexFile = ["index.ts", "index.tsx"]
    .map(name => path.join(familiesDir, familyDir, name))
    .find(fs.existsSync);
  if (!indexFile) return [];

  const source = fs.readFileSync(indexFile, "utf8");
  const braced = [...source.matchAll(/export\s*\{([^}]*)\}/g)].flatMap(([, names]) =>
    names.split(",").map(
      name =>
        name
          .trim()
          .split(/\s+as\s+/)
          .pop() ?? "",
    ),
  );
  const namespaced = [...source.matchAll(/export\s*\*\s*as\s+(\w+)/g)].map(([, name]) => name);
  return [...braced, ...namespaced];
};

export const findRegisteredStakePromptFlowExports = (): MobileFamilyFlowExport[] =>
  fs
    .readdirSync(familiesDir, { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .flatMap(entry => readFamilyIndexExports(entry.name))
    .filter(name => stakePromptFlowNamePattern.test(name) && !nonStakePromptFlowExports.has(name))
    .sort();
