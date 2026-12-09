/**
 * Moves every Lumen dependency and pnpm catalog entry to its newest stable version, keeping `^`/`~`
 * and the file formatting. Skips peerDependencies and never downgrades.
 * A package is held back while its Lumen peers do not match the versions chosen, or a Lumen package
 * it needs is not on npm, which happens when a release is only partly published. A held-back
 * package is pinned exactly, even at its declared version, so a fresh install cannot pick the
 * newer release. An exact spec stays exact on later bumps: one this script pinned looks the same
 * as one written by hand.
 */
import { execSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const VERSION = /^([\^~]?)(\d+)\.(\d+)\.(\d+)(\S*)$/;
const STABLE = /^\d+\.\d+\.\d+$/;
const LUMEN_PACKAGE = /^@ledgerhq\/lumen-/;
const LUMEN_DEPENDENCY = /("(@ledgerhq\/lumen-[a-z-]+)"\s*:\s*")([^"]+)"/g;
const LUMEN_CATALOG_ENTRY =
  /^(\s+["']?(@ledgerhq\/lumen-[a-z-]+)["']?\s*:\s*["']?)([^"'\s#]+)(.*)$/;
const DEPENDENCY_FIELDS = ["dependencies", "devDependencies", "optionalDependencies"];
const MAX_STEPS = 20;
const changes = [];
const notes = [];
const cache = new Map();
let targets = new Map();
let held = new Set();

/** `npm view <args> --json` parsed, or null when npm prints nothing. */
const npmView = args => {
  if (!cache.has(args)) {
    const out = execSync(`npm view ${args} --json`).toString().trim();
    cache.set(args, out ? JSON.parse(out) : null);
  }
  return cache.get(args);
};

const parts = version => version.split(".").map(Number);

const compareVersions = (a, b) => {
  const [x, y] = [parts(a), parts(b)];
  return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
};

/** Whether stable `next` is newer than `current`; a prerelease loses to its own stable release. */
const isNewer = (next, current) => {
  const a = next.match(VERSION);
  const b = current.match(VERSION);
  if (!a || !b || a[5]) return false;
  for (let i = 2; i <= 4; i++)
    if (Number(a[i]) !== Number(b[i])) return Number(a[i]) > Number(b[i]);
  return b[5].startsWith("-");
};

/** The exclusive upper bound of a `^` or `~` range. */
const upperBound = (op, [major, minor, patch]) => {
  if (op === "~") return [major, minor + 1, 0];
  if (major > 0) return [major + 1, 0, 0];
  return minor > 0 ? [0, minor + 1, 0] : [0, 0, patch + 1];
};

/** Whether `version` meets an exact, `^`, `~` or `>=` range. Other syntax never does, so it holds. */
const satisfies = (version, range) => {
  const match = range.trim().match(/^([\^~]|>=)?\s*(\d+\.\d+\.\d+)$/);
  if (!match) return false;
  const [, op = "", base] = match;
  if (compareVersions(version, base) < 0) return false;
  if (op === ">=") return true;
  if (op === "") return compareVersions(version, base) === 0;
  return compareVersions(version, upperBound(op, parts(base)).join(".")) < 0;
};

/** Stable versions of a package, newest first. */
const stableVersions = name =>
  [npmView(`${name} versions`)]
    .flat()
    .filter(version => STABLE.test(version ?? ""))
    .toSorted((a, b) => compareVersions(b, a));

/** The npm `latest` version when it is stable, else the newest stable version. */
const newestStable = name => {
  const latest = npmView(`${name} version`);
  return STABLE.test(latest ?? "") ? latest : stableVersions(name)[0];
};

/**
 * Stable versions from `newest` down to `floor`, the version the repo already declares. Just
 * `floor` when it is above them, so the package still constrains its peers' versions.
 */
const candidatesOf = (name, floor) => {
  const newest = newestStable(name);
  if (!newest) notes.push(`Skipped ${name}: no stable version on npm.`);
  if (!newest) return [];
  const versions = stableVersions(name).filter(
    version => compareVersions(version, floor) >= 0 && compareVersions(version, newest) <= 0,
  );
  return versions.length || !stableVersions(name).includes(floor) ? versions : [floor];
};

/** Whether npm has a stable version of `name` within `range`. */
const isPublished = (name, range) =>
  stableVersions(name).some(version => satisfies(version, range));

/** The `[name, range]` Lumen entries of one dependency field of a published package version. */
const lumenRequirements = (name, version, field) =>
  Object.entries(npmView(`${name}@${version} ${field}`) ?? {}).filter(([dep]) =>
    LUMEN_PACKAGE.test(dep),
  );

/**
 * The Lumen requirements of a package version that cannot be met: a peer the repo declares must
 * match the chosen version, any other peer or dependency must be on npm. A dependency is installed
 * on its own, so the repo's version of it never conflicts.
 */
const unmetPeers = (name, version, chosen) => [
  ...lumenRequirements(name, version, "peerDependencies").filter(([peer, range]) =>
    chosen.has(peer) ? !satisfies(chosen.get(peer), range) : !isPublished(peer, range),
  ),
  ...lumenRequirements(name, version, "dependencies").filter(
    ([dep, range]) => !isPublished(dep, range),
  ),
];

/** Takes an older version that fits the chosen peers, else lowers the unmet peers; false if stuck. */
const resolveConflict = (options, chosen, [name, version]) => {
  const older = peer =>
    (options.get(peer) ?? []).filter(v => compareVersions(v, chosen.get(peer)) < 0);
  const fitting = older(name).find(v => unmetPeers(name, v, chosen).length === 0);
  if (fitting) return Boolean(chosen.set(name, fitting));
  const lowerable = unmetPeers(name, version, chosen)
    .map(([peer]) => peer)
    .filter(peer => older(peer).length);
  lowerable.forEach(peer => chosen.set(peer, older(peer)[0]));
  return lowerable.length > 0;
};

/** One version per package, never below its floor, whose Lumen peers match; empty when none is. */
const resolveTargets = options => {
  const chosen = new Map([...options].map(([name, versions]) => [name, versions[0]]));
  for (let step = 0; step < MAX_STEPS; step++) {
    const conflict = [...chosen].find(
      ([name, version]) => unmetPeers(name, version, chosen).length,
    );
    if (!conflict) return chosen;
    if (!resolveConflict(options, chosen, conflict)) break;
  }
  notes.push("No consistent set of Lumen versions found: nothing bumped.");
  return new Map();
};

/** The spec moved to its resolved target when newer, or pinned when held; the spec unchanged otherwise. */
const bump = (file, name, spec) => {
  const match = spec.match(VERSION);
  const target = targets.get(name);
  if (!match || !target) return spec;
  const current = spec.slice(match[1].length);
  const pin = held.has(name) && match[1] !== "" && current === target;
  if (!pin && !isNewer(target, current)) return spec;
  const next = (held.has(name) ? "" : match[1]) + target;
  changes.push(`${file} ${name} ${spec} -> ${next}`);
  return next;
};

/** Every package.json under `dir`, outside node_modules and .git. */
const manifestsIn = dir =>
  readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    if (entry.name === "node_modules" || entry.name === ".git") return [];
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return manifestsIn(path);
    return entry.name === "package.json" ? [path] : [];
  });

/** The start and end offsets of a dependency field's braces in a manifest, or null. */
const blockSpan = (text, field) => {
  const open = text.match(new RegExp(`"${field}"\\s*:\\s*\\{`));
  if (!open) return null;
  const from = open.index + open[0].length;
  return [from, text.indexOf("}", from)];
};

/** The `[name, spec]` Lumen entries of a manifest's dependency fields. */
const manifestEntries = file => {
  const text = readFileSync(file, "utf8");
  return DEPENDENCY_FIELDS.map(field => blockSpan(text, field))
    .filter(Boolean)
    .flatMap(([from, to]) => [...text.slice(from, to).matchAll(LUMEN_DEPENDENCY)])
    .map(match => [match[2], match[3]]);
};

/** The `[name, spec]` Lumen entries of a pnpm catalog. */
const catalogEntries = file =>
  readFileSync(file, "utf8")
    .split("\n")
    .map(line => line.match(LUMEN_CATALOG_ENTRY))
    .filter(Boolean)
    .map(match => [match[2], match[3]]);

/** The highest version each package is declared at, ignoring specs that are not versions. */
const floorsOf = entries => {
  const floors = new Map();
  for (const [name, spec] of entries) {
    const match = spec.match(VERSION);
    const version = match?.slice(2, 5).join(".");
    if (version && !(compareVersions(floors.get(name) ?? "0.0.0", version) > 0))
      floors.set(name, version);
  }
  return floors;
};

/** Bumps the Lumen entries of each dependency field, editing only inside its braces. */
const bumpManifest = file => {
  let text = readFileSync(file, "utf8");
  for (const field of DEPENDENCY_FIELDS) {
    const span = blockSpan(text, field);
    if (!span) continue;
    const [from, to] = span;
    const block = text
      .slice(from, to)
      .replace(LUMEN_DEPENDENCY, (_, head, name, spec) => `${head}${bump(file, name, spec)}"`);
    text = text.slice(0, from) + block + text.slice(to);
  }
  writeFileSync(file, text);
};

/** Bumps the Lumen entries of a pnpm catalog, keeping quotes and trailing comments. */
const bumpCatalog = file => {
  const lines = readFileSync(file, "utf8")
    .split("\n")
    .map(line => {
      const match = line.match(LUMEN_CATALOG_ENTRY);
      return match ? match[1] + bump(file, match[2], match[3]) + match[4] : line;
    });
  writeFileSync(file, lines.join("\n"));
};

const manifests = manifestsIn(".");
const catalog = existsSync("pnpm-workspace.yaml") ? ["pnpm-workspace.yaml"] : [];
const floors = floorsOf([
  ...manifests.flatMap(manifestEntries),
  ...catalog.flatMap(catalogEntries),
]);
const options = new Map(
  [...floors]
    .map(([name, floor]) => [name, candidatesOf(name, floor)])
    .filter(([, versions]) => versions.length),
);
targets = resolveTargets(options);
held = new Set(
  [...targets].filter(([name, version]) => version !== options.get(name)[0]).map(([name]) => name),
);
for (const name of held)
  notes.push(`Held ${name} at ${targets.get(name)}: newest is ${options.get(name)[0]}.`);
manifests.forEach(bumpManifest);
catalog.forEach(bumpCatalog);
console.log([...changes, ...notes].join("\n") || "No Lumen version to move.");
