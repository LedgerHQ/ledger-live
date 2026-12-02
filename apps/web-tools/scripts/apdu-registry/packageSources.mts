import { posix } from "node:path";
import type { InstalledPackage, Io, PackageManifest, VirtualPackage } from "./types.mts";

export const TEST_SOURCE = /(^|\/)(__tests__|__mocks__|__fixtures__)\/|\.(test|spec|stub)\.tsx?$/;

const SOURCE_MAP = /\.m?js\.map$/;
const TS_SOURCE = /\.tsx?$/;
const DECLARATION = /\.d\.tsx?$/;

type SourceMap = { sources: string[]; sourceRoot: string; sourcesContent: (string | null)[] };

function parseSourceMap(text: string): SourceMap {
  const raw = JSON.parse(text) as Partial<SourceMap>;
  return {
    sources: raw.sources ?? [],
    sourceRoot: raw.sourceRoot ?? "",
    sourcesContent: raw.sourcesContent ?? [],
  };
}

function listFiles(io: Io, dir: string, accept: (path: string) => boolean): string[] {
  return io.listDir(dir).flatMap(child => {
    const path = posix.join(dir, child);
    if (child === "node_modules") return [];
    if (io.isDirectory(path)) return listFiles(io, path, accept);
    return accept(path) ? [path] : [];
  });
}

function rootExportCondition(exportsField: unknown, condition: string): unknown {
  if (typeof exportsField !== "object" || exportsField === null) return undefined;
  const root: unknown = (exportsField as Record<string, unknown>)["."];
  return typeof root === "object" && root !== null
    ? (root as Record<string, unknown>)[condition]
    : undefined;
}

export function esmEntry(manifest: PackageManifest): string | undefined {
  const candidates = [
    rootExportCondition(manifest.exports, "import"),
    rootExportCondition(manifest.exports, "default"),
    manifest.module,
    manifest.main,
  ];
  const entry = candidates.find((candidate): candidate is string => typeof candidate === "string");
  return entry?.replace(/^\.\//, "");
}

export function scanDirectory(entry: string | undefined): string {
  const segments = entry === undefined ? [] : entry.split("/");
  if (segments[0] === "lib" && segments.length > 2) return `lib/${segments[1]}`;
  return segments.length > 1 ? segments[0] : "lib";
}

function isSourceFile(path: string, base: string): boolean {
  return (
    TS_SOURCE.test(path) && !DECLARATION.test(path) && !TEST_SOURCE.test(posix.relative(base, path))
  );
}

export function readSourceTree(io: Io, dir: string): Map<string, string> {
  const files = new Map<string, string>();
  for (const path of listFiles(io, dir, candidate => isSourceFile(candidate, dir))) {
    files.set(path, io.readText(path) as string);
  }
  return files;
}

export function loadPackageSources(io: Io, pkg: InstalledPackage): VirtualPackage {
  const root = `/${pkg.name}`;
  const entryFile = esmEntry(pkg.manifest);
  const entryMap = entryFile === undefined ? undefined : posix.join(pkg.dir, `${entryFile}.map`);
  const mapFiles = listFiles(io, posix.join(pkg.dir, scanDirectory(entryFile)), path =>
    SOURCE_MAP.test(path),
  );
  const files = new Map<string, string>();
  const missingContent: string[] = [];
  let emptyMaps = 0;
  let entry: string | undefined;
  for (const mapFile of mapFiles) {
    const map = parseSourceMap(io.readText(mapFile) as string);
    if (map.sources.length === 0) emptyMaps++;
    map.sources.forEach((source, index) => {
      const absolute = posix.resolve(posix.dirname(mapFile), map.sourceRoot, source);
      const relative = posix.relative(pkg.dir, absolute);
      if (relative.startsWith("..") || TEST_SOURCE.test(relative)) return;
      const virtual = posix.join(root, relative);
      if (mapFile === entryMap && entry === undefined) entry = virtual;
      const content = map.sourcesContent[index] ?? io.readText(absolute);
      if (content === undefined) missingContent.push(relative);
      else files.set(virtual, content);
    });
  }
  if (mapFiles.length === 0) {
    const sourceDir = posix.join(pkg.dir, "src");
    for (const [path, content] of readSourceTree(io, sourceDir)) {
      files.set(posix.join(root, posix.relative(pkg.dir, path)), content);
    }
  }
  return {
    name: pkg.name,
    version: pkg.version,
    root,
    files,
    entry,
    mapCount: mapFiles.length,
    emptyMaps,
    missingContent,
  };
}
