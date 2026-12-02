import { posix } from "node:path";
import { WorkspaceRootNotFoundError } from "./errors.mts";
import { DMK_PACKAGE } from "./extractKits.mts";
import { compareText } from "./ordering.mts";
import type {
  DependencyMap,
  Finding,
  InstalledPackage,
  Io,
  PackageManifest,
  WorkspacePackage,
} from "./types.mts";

export const KIT_NAME =
  /^@ledgerhq\/(device-management-kit|device-contacts-kit|dmk-[a-z0-9-]+|device-signer-kit-[a-z0-9-]+|device-trusted-app-kit-[a-z0-9-]+)$/;

export const OS_LEVEL_KIT = /^@ledgerhq\/(device-management-kit|dmk-[a-z0-9-]+)$/;

export const WORKSPACE_FILE = "pnpm-workspace.yaml";

const FOLLOW = /^@(ledgerhq|features|domain|shared|devtools)\//;
const PUBLISHED_SCOPE = "@ledgerhq/";
const WALK_SKIP = new Set(["node_modules", "dist", "lib", "lib-es"]);
const EXACT_VERSION = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;
const CATALOG_SPEC = "catalog:";
const WEB_TOOLS_MANIFEST = "apps/web-tools/package.json";

export function readManifest(io: Io, dir: string): PackageManifest | undefined {
  const text = io.readText(posix.join(dir, "package.json"));
  return text === undefined ? undefined : (JSON.parse(text) as PackageManifest);
}

export function findWorkspaceRoot(io: Io, fromDir: string): string {
  let dir = io.realpath(fromDir);
  while (!io.exists(posix.join(dir, WORKSPACE_FILE))) {
    const parent = posix.dirname(dir);
    if (parent === dir) throw new WorkspaceRootNotFoundError(fromDir);
    dir = parent;
  }
  return dir;
}

function unquote(value: string): string {
  return value.replace(/^(["'])(.*)\1$/, "$2");
}

function topLevelBlock(yaml: string, key: string): string[] {
  const lines = yaml.split(/\r?\n/);
  const header = new RegExp(`^${key}:\\s*(#.*)?$`);
  const start = lines.findIndex(line => header.test(line));
  if (start < 0) return [];
  const block: string[] = [];
  for (const line of lines.slice(start + 1)) {
    if (/^\S/.test(line)) break;
    block.push(line);
  }
  return block;
}

export function readWorkspaceGlobs(yaml: string): string[] {
  return topLevelBlock(yaml, "packages").flatMap(line => {
    const match = /^\s+-\s+(.+?)\s*$/.exec(line);
    return match ? [unquote(match[1])] : [];
  });
}

export function readCatalog(yaml: string): Map<string, string> {
  const catalog = new Map<string, string>();
  for (const line of topLevelBlock(yaml, "catalog")) {
    const match = /^\s+("[^"]+"|'[^']+'|[^\s#"'][^:]*?)\s*:\s*(.+?)\s*$/.exec(line);
    if (match) catalog.set(unquote(match[1]), unquote(match[2].replace(/\s+#.*$/, "")));
  }
  return catalog;
}

function hasManifest(io: Io, dir: string): boolean {
  return io.exists(posix.join(dir, "package.json"));
}

function walkPackages(io: Io, dir: string, found: Set<string>): void {
  if (hasManifest(io, dir)) found.add(dir);
  for (const child of io.listDir(dir)) {
    const path = posix.join(dir, child);
    if (!WALK_SKIP.has(child) && !child.startsWith(".") && io.isDirectory(path)) {
      walkPackages(io, path, found);
    }
  }
}

export function listWorkspacePackages(io: Io, root: string, globs: string[]): WorkspacePackage[] {
  const dirs = new Set<string>();
  for (const glob of globs.filter(pattern => !pattern.startsWith("!"))) {
    if (glob.endsWith("/**")) {
      walkPackages(io, posix.join(root, glob.slice(0, -3)), dirs);
    } else if (glob.endsWith("/*")) {
      const base = posix.join(root, glob.slice(0, -2));
      for (const child of io.listDir(base)) {
        const dir = posix.join(base, child);
        if (hasManifest(io, dir)) dirs.add(dir);
      }
    } else if (hasManifest(io, posix.join(root, glob))) {
      dirs.add(posix.join(root, glob));
    }
  }
  return [...dirs].sort().flatMap(dir => {
    const manifest = readManifest(io, dir);
    return manifest ? [{ dir, manifest }] : [];
  });
}

export function resolveFrom(io: Io, fromDir: string, name: string): string | undefined {
  let dir = io.realpath(fromDir);
  for (;;) {
    const candidate = posix.join(dir, "node_modules", name);
    if (io.exists(posix.join(candidate, "package.json"))) return io.realpath(candidate);
    const parent = posix.dirname(dir);
    if (parent === dir) return undefined;
    dir = parent;
  }
}

function followedDependencies(manifest: PackageManifest, isRoot: boolean): string[] {
  const sections: (DependencyMap | undefined)[] = [
    manifest.dependencies,
    manifest.optionalDependencies,
    manifest.peerDependencies,
    isRoot ? manifest.devDependencies : undefined,
  ];
  const names = new Set(sections.flatMap(section => Object.keys(section ?? {})));
  return [...names].filter(name => FOLLOW.test(name)).sort();
}

function isWorkspaceDir(dir: string, root: string): boolean {
  return dir.startsWith(`${root}/`) && !dir.includes("/node_modules/");
}

export function indexInstalledPackages(
  io: Io,
  startDir: string,
  root: string,
): Map<string, InstalledPackage[]> {
  const index = new Map<string, InstalledPackage[]>();
  const queue = [{ dir: io.realpath(startDir), isRoot: true }];
  const seen = new Set<string>();
  for (let position = 0; position < queue.length; position++) {
    const { dir, isRoot } = queue[position];
    const manifest = seen.has(dir) ? undefined : readManifest(io, dir);
    seen.add(dir);
    if (!manifest) continue;
    const installed: InstalledPackage = {
      name: manifest.name,
      version: manifest.version,
      dir,
      workspace: isWorkspaceDir(dir, root),
      manifest,
    };
    index.set(manifest.name, [...(index.get(manifest.name) ?? []), installed]);
    for (const dependency of followedDependencies(manifest, isRoot)) {
      const resolved = resolveFrom(io, dir, dependency);
      if (resolved !== undefined) queue.push({ dir: resolved, isRoot: false });
    }
  }
  return index;
}

function declaredDependencies(manifest: PackageManifest): [string, string][] {
  const sections = [
    manifest.dependencies,
    manifest.devDependencies,
    manifest.peerDependencies,
    manifest.optionalDependencies,
  ];
  return sections.flatMap(section => Object.entries(section ?? {}));
}

function dependsOnDmk(manifest: PackageManifest): boolean {
  return [manifest.dependencies, manifest.peerDependencies].some(
    section => section !== undefined && Object.hasOwn(section, DMK_PACKAGE),
  );
}

export function compareVersions(left: string, right: string): number {
  return left.localeCompare(right, "en", { numeric: true });
}

function expectedVersion(spec: string, catalog: Map<string, string>, kit: string) {
  if (spec === CATALOG_SPEC) return catalog.get(kit);
  return EXACT_VERSION.test(spec) ? spec : undefined;
}

export type KitDiscoveryInput = {
  io: Io;
  root: string;
  workspacePackages: WorkspacePackage[];
  catalog: Map<string, string>;
  index: Map<string, InstalledPackage[]>;
  strict: boolean;
  shipsCommands: (pkg: InstalledPackage) => boolean;
};

export function discoverKits(input: KitDiscoveryInput): {
  kits: InstalledPackage[];
  findings: Finding[];
} {
  const { io, root, workspacePackages, catalog, index, strict } = input;
  const findings: Finding[] = [];
  const kits: InstalledPackage[] = [];
  const workspaceNames = new Set(workspacePackages.map(({ manifest }) => manifest.name));
  const shapes = new Map<string, boolean>();
  const isShapedKit = (pkg: InstalledPackage): boolean => {
    const shaped = !pkg.workspace && dependsOnDmk(pkg.manifest) && input.shipsCommands(pkg);
    shapes.set(pkg.name, shaped);
    return shaped;
  };
  const isDeclaredKit = (name: string, fromDir: string): boolean => {
    if (KIT_NAME.test(name)) return true;
    const known = shapes.get(name);
    if (known !== undefined) return known;
    if (!name.startsWith(PUBLISHED_SCOPE) || workspaceNames.has(name)) return false;
    const dir = resolveFrom(io, fromDir, name);
    const manifest = dir === undefined ? undefined : readManifest(io, dir);
    return dir !== undefined && manifest !== undefined
      ? isShapedKit({ name, version: manifest.version, dir, workspace: false, manifest })
      : false;
  };
  const declaredKits = (manifest: PackageManifest, fromDir: string): [string, string][] =>
    declaredDependencies(manifest).filter(([name]) => isDeclaredKit(name, fromDir));
  const installedKits = [...index]
    .map(
      ([name, versions]) =>
        [name, [...versions].sort((a, b) => compareVersions(a.version, b.version))] as const,
    )
    .filter(
      ([name, installed]) => KIT_NAME.test(name) || isShapedKit(installed[installed.length - 1]),
    )
    .sort(([a], [b]) => compareText(a, b));
  for (const [name, installed] of installedKits) {
    if (installed.length > 1) {
      findings.push({
        level: "warning",
        code: "multiple-versions",
        origin: name,
        file: WORKSPACE_FILE,
        line: 0,
        message: `${name} is installed in versions ${installed.map(kit => kit.version).join(", ")}: only the highest is read`,
      });
    }
    kits.push(installed[installed.length - 1]);
  }

  const declarers = new Map<string, { dirs: string[]; spec: string }>();
  for (const { dir, manifest } of workspacePackages) {
    for (const [kit, spec] of declaredKits(manifest, dir)) {
      const entry = declarers.get(kit) ?? { dirs: [], spec };
      entry.dirs.push(posix.relative(root, dir));
      declarers.set(kit, entry);
    }
  }
  for (const [kit, { dirs, spec }] of [...declarers].sort(([a], [b]) => compareText(a, b))) {
    if (index.has(kit)) continue;
    const devSpec = catalog.has(kit) ? CATALOG_SPEC : spec;
    findings.push({
      level: "warning",
      code: "kit-not-installed",
      origin: kit,
      file: WEB_TOOLS_MANIFEST,
      line: 0,
      message: `${kit} is declared by ${dirs.join(", ")} but is not installed for web-tools: add "${kit}": "${devSpec}" to apps/web-tools devDependencies`,
    });
  }

  const indexedWorkspaceDirs = new Set(
    [...index.values()].flat().flatMap(installed => (installed.workspace ? [installed.dir] : [])),
  );
  for (const { dir, manifest } of workspacePackages) {
    if (!indexedWorkspaceDirs.has(dir)) continue;
    for (const [kit, spec] of declaredKits(manifest, dir)) {
      const expected = expectedVersion(spec, catalog, kit);
      const resolved = resolveFrom(io, dir, kit);
      const actual = resolved === undefined ? undefined : readManifest(io, resolved)?.version;
      if (expected === undefined || actual === undefined || actual === expected) continue;
      findings.push({
        level: strict ? "error" : "warning",
        code: "stale-install",
        origin: kit,
        file: posix.join(posix.relative(root, dir), "package.json"),
        line: 0,
        message: `${kit} installed ${actual} for ${manifest.name}, expected ${expected}: run pnpm install`,
      });
    }
  }
  return { kits, findings };
}
