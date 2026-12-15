// Maps every e2e spec file to the team(s) that own it, so the `team` workflow input can be expanded
// into selectors the runners already understand — no new tag, no spec annotation, no stored
// registry.
//
// Ownership is READ FROM THE SOURCE: desktop specs pass `ownedBy()` or set the `teamOwner` fixture
// option and mobile runners call `setTeamOwner()`, through a `Team.<MEMBER>` reference or the
// `coinTeamOwner` helper, which counts as both of its teams. Coverage is 100% on both suites.
//
// CI-only (see ./README.md): never imported by the test runtime.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { SPEC_ANCHOR, escapeLiteral } from "./escaping.mjs";

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(currentDir, "../../..");

// Closed vocabulary, mirroring libs/live-e2e-shared/src/enum/Team.ts. Duplicated here on purpose:
// the mobile determine-builds job sparse-checks-out e2e/tooling/filter but NOT libs/, so this file
// must not reach outside the checked-out tree.
export const TEAM_SLUGS = Object.freeze([
  "bst",
  "buy-and-sell",
  "coin-integration",
  "earn",
  "engagement",
  "my-ledger-onboarding",
  "perps",
  "predictions",
  "swap",
  "wallet-xp",
]);

const TEAM_REFERENCE = /\bTeam\.([A-Z][A-Z0-9_]*)\b/g;
const IMPORT_SOURCE = /(?:from|import)\s*["']([^"']+)["']/g;

const IMPORT_ALIASES = [
  ["@e2e/", "e2e/mobile/"],
  ["@e2e-mobile/", "e2e/mobile-v2/"],
  ["tests/", "e2e/desktop/tests/"],
];

// Helpers that pick the owner at collection time from the currency. A spec that reaches one can
// belong to any team it returns, so it is attributed to ALL of them: a team filter must
// over-select a shared spec, never silently drop it.
// Keep in sync with libs/live-e2e-shared/src/data/coinTeamOwner.ts.
const TEAM_OWNER_HELPERS = new Map([["coinTeamOwner", ["BST", "COIN_INTEGRATION"]]]);

const MAX_IMPORT_DEPTH = 3;

// Team.WALLET_XP -> "wallet-xp". The enum's *values* ("Wallet XP", "BuyAndSell") are Allure
// display strings: inconsistent, and not safe to drop into a regex. The member name is the slug.
export function teamSlug(member) {
  return member.toLowerCase().replaceAll("_", "-");
}

const fileCache = new Map();

function readFileCached(filePath) {
  let text = fileCache.get(filePath);
  if (text === undefined) {
    text = fs.readFileSync(filePath, "utf8");
    fileCache.set(filePath, text);
  }
  return text;
}

function readTeamsIn(content) {
  const teams = new Set();
  for (const [, member] of content.matchAll(TEAM_REFERENCE)) teams.add(member);
  for (const [helper, members] of TEAM_OWNER_HELPERS) {
    if (content.includes(helper)) for (const member of members) teams.add(member);
  }
  return teams;
}

function resolveImport(fromFile, source) {
  let target;
  if (source.startsWith(".")) {
    target = path.resolve(path.dirname(fromFile), source);
  } else {
    const alias = IMPORT_ALIASES.find(([prefix]) => source.startsWith(prefix));
    if (!alias) return undefined;
    target = path.join(repoRoot, alias[1], source.slice(alias[0].length));
  }
  for (const candidate of [`${target}.ts`, path.join(target, "index.ts")]) {
    // A spec never owns another spec: only shared runners/helpers are followed.
    if (candidate.endsWith(".spec.ts")) continue;
    if (fs.existsSync(candidate)) return candidate;
  }
  return undefined;
}

// Text of the local helpers a spec imports, followed up to MAX_IMPORT_DEPTH levels.
export function readLocalImports(specPath) {
  const texts = [];
  const seen = new Set([specPath]);
  let level = [[specPath, readFileCached(specPath)]];
  for (let depth = 0; depth < MAX_IMPORT_DEPTH; depth += 1) {
    const next = [];
    for (const [file, text] of level) {
      for (const [, source] of text.matchAll(IMPORT_SOURCE)) {
        const target = resolveImport(file, source);
        if (!target || seen.has(target)) continue;
        seen.add(target);
        try {
          const targetText = readFileCached(target);
          texts.push(targetText);
          next.push([target, targetText]);
        } catch {
          continue;
        }
      }
    }
    level = next;
  }
  return texts;
}

// ADDITIVE, because ownership is per-TEST, not per-file: a spec can legitimately have several
// owners and the filter must over-select rather than silently drop.
// e2e/desktop/tests/specs/newSendFlow.tx.spec.ts is the case that proves it — its registrar
// (utils/newSendFlowUtils.ts) picks each entry's owner with `coinTeamOwner`, so some entries are
// BST and the rest Coin-integration, which is what Allure reports. Attributing the file to one team
// alone would hide the other's tests from its `team=` run and turn a green run into missing coverage.
// The spec's own `Team.*` references seed the set; imports are then walked to pick up the
// fallbacks a shared registrar/runner supplies (which is also how mobile's thin shims get an
// owner at all). The walk stops at the first depth that contributes something new.
function teamsForSpec(specPath) {
  const content = readFileCached(specPath);
  const own = readTeamsIn(content);
  const found = new Set(own);
  const seen = new Set([specPath]);
  let level = [[specPath, content]];
  for (let depth = 0; depth < MAX_IMPORT_DEPTH && found.size === own.size; depth += 1) {
    const next = [];
    for (const [file, text] of level) {
      for (const [, source] of text.matchAll(IMPORT_SOURCE)) {
        const target = resolveImport(file, source);
        if (!target || seen.has(target)) continue;
        seen.add(target);
        let targetText;
        try {
          targetText = readFileCached(target);
        } catch {
          continue;
        }
        for (const member of readTeamsIn(targetText)) found.add(member);
        next.push([target, targetText]);
      }
    }
    level = next;
  }
  return found;
}

export function buildTeamIndex(files) {
  const index = new Map();
  for (const file of files) {
    for (const member of teamsForSpec(file)) {
      const slug = teamSlug(member);
      if (!index.has(slug)) index.set(slug, []);
      index.get(slug).push(file);
    }
  }
  return new Map([...index].sort(([a], [b]) => a.localeCompare(b)));
}

// Detox matches a spec by literal path substring, so a wholly-owned directory stands in for every
// spec beneath it. Never collapses to the scan root itself.
function collapseToDirectories(teamPaths, allPaths, rootRel) {
  const tally = (paths, into) => {
    for (const filePath of paths) {
      let dir = path.dirname(filePath);
      while (dir.startsWith(`${rootRel}/`)) {
        into.set(dir, (into.get(dir) ?? 0) + 1);
        dir = path.dirname(dir);
      }
    }
  };
  const total = new Map();
  const owned = new Map();
  tally(allPaths, total);
  tally(teamPaths, owned);

  const needles = new Set();
  for (const filePath of teamPaths) {
    let best;
    let dir = path.dirname(filePath);
    while (dir.startsWith(`${rootRel}/`)) {
      if (owned.get(dir) === total.get(dir)) best = dir;
      dir = path.dirname(dir);
    }
    needles.add(best ? `${best}/` : filePath);
  }
  return [...needles].sort();
}

export function createTeamExpander({ files, specRoot, runner }) {
  const index = buildTeamIndex(files);
  const isMobile = runner === "mobile" || runner === "detox";
  // Reading the spec files themselves still assumes the process is at the repo root; resolve.mjs
  // guarantees that with useRepoRootCwd().
  const repoRelative = target =>
    path.relative(repoRoot, path.resolve(repoRoot, target)).replaceAll(path.sep, "/");
  const rootRel = repoRelative(specRoot);
  const toRel = filePath => repoRelative(filePath);
  const allRel = files.map(toRel);

  return {
    knownSlugs: TEAM_SLUGS,
    ownedSlugs: [...index.keys()],
    specCount: slug => index.get(slug)?.length ?? 0,
    specs: slug => index.get(slug) ?? [],
    // [] when the team owns nothing here. The caller warns; it must never mean "match everything".
    expand(slug) {
      const teamFiles = index.get(slug);
      if (!teamFiles?.length) return [];
      return isMobile
        ? collapseToDirectories(teamFiles.map(toRel), allRel, rootRel)
        : teamFiles.map(file => SPEC_ANCHOR + escapeLiteral(path.basename(file)));
    },
  };
}
