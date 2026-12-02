import { posix } from "node:path";
import type { Io } from "../types.mts";

export type MemoryIoInput = {
  files?: Record<string, string>;
  symlinks?: Record<string, string>;
  modules?: Record<string, unknown>;
  dirs?: string[];
};

export type MemoryIo = Io & { files: Map<string, string>; writes: string[] };

function ancestors(path: string): string[] {
  const found: string[] = [];
  for (let dir = posix.dirname(path); dir !== posix.dirname(dir); dir = posix.dirname(dir)) {
    found.push(dir);
  }
  return [...found, "/"];
}

export function createMemoryIo(input: MemoryIoInput = {}): MemoryIo {
  const files = new Map(Object.entries(input.files ?? {}));
  const symlinks = new Map(Object.entries(input.symlinks ?? {}));
  const modules = new Map(Object.entries(input.modules ?? {}));
  const writes: string[] = [];

  const realpath = (path: string): string => {
    let current = posix.normalize(path);
    for (let hops = 0; hops < 40; hops++) {
      const link = [...symlinks.keys()]
        .filter(from => current === from || current.startsWith(`${from}/`))
        .sort((a, b) => b.length - a.length)[0];
      if (link === undefined) return current;
      current = posix.join(symlinks.get(link) as string, current.slice(link.length));
    }
    return current;
  };

  const directories = () =>
    new Set([
      ...(input.dirs ?? []),
      ...[...files.keys(), ...(input.dirs ?? []), ...symlinks.keys()].flatMap(ancestors),
    ]);

  const isDirectory = (path: string) => directories().has(realpath(path));

  return {
    files,
    writes,
    readText: path => files.get(realpath(path)),
    exists: path => files.has(realpath(path)) || isDirectory(path),
    isDirectory,
    listDir: path => {
      const dir = realpath(path);
      const entries = [...files.keys(), ...directories(), ...symlinks.keys()];
      const names = entries
        .filter(entry => entry !== dir && posix.dirname(entry) === dir)
        .map(entry => posix.basename(entry));
      return [...new Set(names)].sort();
    },
    realpath: path => {
      const resolved = realpath(path);
      if (!files.has(resolved) && !directories().has(resolved)) {
        throw new Error(`ENOENT: ${path}`);
      }
      return resolved;
    },
    writeFileAtomic: (path, content) => {
      writes.push(path);
      files.set(realpath(path), content);
    },
    loadModule: path => {
      if (!modules.has(path)) throw new Error(`Cannot load ${path}`);
      return modules.get(path);
    },
  };
}
