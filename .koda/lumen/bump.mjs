/**
 * Moves every Lumen dependency and pnpm catalog entry to npm `latest`, keeping `^`/`~` and the
 * file formatting. Skips peerDependencies, never downgrades, never targets a prerelease.
 * A package is held back while its Lumen peers do not match the versions chosen, which happens
 * when a release is only partly published.
 */
import { execSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const VERSION = /^([\^~]?)(\d+)\.(\d+)\.(\d+)(\S*)$/;
const STABLE = /^\d+\.\d+\.\d+$/;
const LUMEN_NAME = /@ledgerhq\/lumen-[a-z-]+/g;
const LUMEN_DEPENDENCY = /("(@ledgerhq\/lumen-[a-z-]+)"\s*:\s*")([^"]+)"/g;
const LUMEN_CATALOG_ENTRY =
  /^(\s+["']?(@ledgerhq\/lumen-[a-z-]+)["']?\s*:\s*["']?)([^"'\s#]+)(.*)$/;
const DEPENDENCY_FIELDS = ["dependencies", "devDependencies", "optionalDependencies"];
const MAX_STEPS = 20;
const changes = [];
const notes = [];
const cache = new Map();
let targets = new Map();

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

/** Whether `version` meets an exact, `^`, `~` or `>=` range. Other syntax never blocks. */
const satisfies = (version, range) => {
  const match = range.trim().match(/^([\^~]|>=)?(\d+\.\d+\.\d+)$/);
  if (!match) return true;
  const [, op = "", base] = match;
  if (compareVersions(version, base) < 0) return false;
  if (op === ">=") return true;
  if (op === "") return compareVersions(version, base) === 0;
  return compareVersions(version, upperBound(op, parts(base)).join(".")) < 0;
};

/** The npm `latest` version of a package. */
const latestOf = name => npmView(`${name} version`);

/** Stable versions of a package, newest first. */
const stableVersions = name =>
  [npmView(`${name} versions`)]
    .flat()
    .filter(version => STABLE.test(version))
    .sort((a, b) => compareVersions(b, a));

/** The Lumen peers of a package version that are not satisfied by the chosen versions. */
const unmetPeers = (name, version, chosen) =>
  Object.entries(npmView(`${name}@${version} peerDependencies`) ?? {}).filter(
    ([peer, range]) => chosen.has(peer) && !satisfies(chosen.get(peer), range),
  );

const lowerOne = (chosen, name) => {
  const lower = stableVersions(name).find(
    version => compareVersions(version, chosen.get(name)) < 0,
  );
  if (lower) chosen.set(name, lower);
};

/** Takes the newest older version that fits the chosen peers, else lowers the unmet peers. */
const resolveConflict = (chosen, [name, version]) => {
  const fitting = stableVersions(name)
    .filter(older => compareVersions(older, version) < 0)
    .slice(0, MAX_STEPS)
    .find(older => unmetPeers(name, older, chosen).length === 0);
  if (fitting) return chosen.set(name, fitting);
  unmetPeers(name, version, chosen).forEach(([peer]) => lowerOne(chosen, peer));
};

/** One version per package whose Lumen peers match; empty when none is found. */
const resolveTargets = names => {
  const chosen = new Map(names.map(name => [name, latestOf(name)]));
  for (let step = 0; step < MAX_STEPS; step++) {
    const conflict = [...chosen].find(
      ([name, version]) => unmetPeers(name, version, chosen).length,
    );
    if (!conflict) return chosen;
    resolveConflict(chosen, conflict);
  }
  notes.push("No consistent set of Lumen versions found: nothing bumped.");
  return new Map();
};

/** The spec moved to its resolved target when that is newer, logged; the spec unchanged otherwise. */
const bump = (file, name, spec) => {
  const match = spec.match(VERSION);
  const target = targets.get(name);
  if (!match || !target || !isNewer(target, spec.slice(match[1].length))) return spec;
  const next = match[1] + target;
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

/** Bumps the Lumen entries of each dependency field, editing only inside its braces. */
const bumpManifest = file => {
  let text = readFileSync(file, "utf8");
  for (const field of DEPENDENCY_FIELDS) {
    const open = text.match(new RegExp(`"${field}"\\s*:\\s*\\{`));
    if (!open) continue;
    const from = open.index + open[0].length;
    const to = text.indexOf("}", from);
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

/** Every Lumen package named in a manifest or the catalog. */
const lumenNames = files => [
  ...new Set(files.flatMap(file => readFileSync(file, "utf8").match(LUMEN_NAME) ?? [])),
];

const manifests = manifestsIn(".");
const catalog = existsSync("pnpm-workspace.yaml") ? ["pnpm-workspace.yaml"] : [];
targets = resolveTargets(lumenNames([...manifests, ...catalog]));
for (const [name, version] of targets) {
  if (version !== latestOf(name))
    notes.push(`Held ${name} at ${version}: latest is ${latestOf(name)}.`);
}
manifests.forEach(bumpManifest);
catalog.forEach(bumpCatalog);
console.log([...changes, ...notes].join("\n") || "No Lumen version to move.");
