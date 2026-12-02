import {
  readFileSync,
  readdirSync,
  realpathSync,
  renameSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import type { Io } from "./types.mts";

function stat(path: string) {
  return statSync(path, { throwIfNoEntry: false });
}

export function createNodeIo(): Io {
  return {
    readText: path => (stat(path)?.isFile() ? readFileSync(path, "utf8") : undefined),
    exists: path => stat(path) !== undefined,
    isDirectory: path => stat(path)?.isDirectory() === true,
    listDir: path => (stat(path)?.isDirectory() ? readdirSync(path).sort() : []),
    realpath: path => realpathSync(path),
    writeFileAtomic: (path, content) => {
      const temporary = `${path}.${process.pid}.tmp`;
      writeFileSync(temporary, content);
      renameSync(temporary, path);
    },
    loadModule: path => createRequire(path)(path),
  };
}
