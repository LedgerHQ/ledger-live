import { mkdirSync, mkdtempSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createNodeIo } from "./io.mts";

describe("createNodeIo", () => {
  let dir: string;
  const io = createNodeIo();

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), "apdu-registry-io-"));
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  it("should read the web-tools package.json when it exists", () => {
    const manifest = JSON.parse(io.readText(join(process.cwd(), "package.json")) as string);
    expect(manifest.name).toBe("@ledgerhq/web-tools");
  });

  it("should return undefined when reading a missing file or a directory", () => {
    expect(io.readText(join(dir, "missing.txt"))).toBeUndefined();
    expect(io.readText(dir)).toBeUndefined();
  });

  it("should tell files, directories and missing paths apart", () => {
    writeFileSync(join(dir, "file.txt"), "content");
    expect(io.exists(join(dir, "file.txt"))).toBe(true);
    expect(io.exists(join(dir, "missing"))).toBe(false);
    expect(io.isDirectory(dir)).toBe(true);
    expect(io.isDirectory(join(dir, "file.txt"))).toBe(false);
    expect(io.isDirectory(join(dir, "missing"))).toBe(false);
  });

  it("should list a directory in sorted order and a non-directory as empty", () => {
    for (const name of ["b.txt", "c.txt", "a.txt"]) writeFileSync(join(dir, name), name);
    expect(io.listDir(dir)).toEqual(["a.txt", "b.txt", "c.txt"]);
    expect(io.listDir(join(dir, "a.txt"))).toEqual([]);
  });

  it("should resolve symbolic links in realpath", () => {
    mkdirSync(join(dir, "target"));
    symlinkSync(join(dir, "target"), join(dir, "link"));
    expect(io.realpath(join(dir, "link"))).toBe(io.realpath(join(dir, "target")));
  });

  it("should replace a file atomically without leaving a temporary file", () => {
    const path = join(dir, "out.ts");
    writeFileSync(path, "old");
    io.writeFileAtomic(path, "new");
    expect(io.readText(path)).toBe("new");
    expect(readdirSync(dir)).toEqual(["out.ts"]);
  });

  it("should load a CommonJS module from its path", () => {
    const path = join(dir, "module.js");
    writeFileSync(path, "module.exports = { answer: 42 };");
    expect(io.loadModule(path)).toEqual({ answer: 42 });
  });
});
