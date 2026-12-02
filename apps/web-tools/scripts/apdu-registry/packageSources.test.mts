import { makeKitPackage, makeSourceMap, manifestJson } from "./fixtures/builders.mts";
import { createMemoryIo } from "./fixtures/memoryIo.mts";
import {
  TEST_SOURCE,
  esmEntry,
  loadPackageSources,
  readSourceTree,
  scanDirectory,
} from "./packageSources.mts";
import type { InstalledPackage, PackageManifest } from "./types.mts";

const DIR = "/store/kit";

function installedFrom(files: Record<string, string>, name = "@ledgerhq/kit"): InstalledPackage {
  const manifest = JSON.parse(files[`${DIR}/package.json`]) as PackageManifest;
  return { name, version: manifest.version, dir: DIR, workspace: false, manifest };
}

describe("esmEntry", () => {
  it("should prefer exports import, then exports default, then module, then main", () => {
    expect(
      esmEntry({
        name: "a",
        version: "1",
        exports: { ".": { import: "./lib/esm/i.js", default: "./d.js" } },
      }),
    ).toBe("lib/esm/i.js");
    expect(
      esmEntry({
        name: "a",
        version: "1",
        exports: { ".": { default: "./d.js" } },
        module: "m.js",
      }),
    ).toBe("d.js");
    expect(
      esmEntry({ name: "a", version: "1", exports: { ".": "./root.js" }, module: "./m.js" }),
    ).toBe("m.js");
    expect(esmEntry({ name: "a", version: "1", exports: "./string.js", main: "main.js" })).toBe(
      "main.js",
    );
    expect(esmEntry({ name: "a", version: "1" })).toBeUndefined();
  });
});

describe("scanDirectory", () => {
  it("should scan the format folder of a lib entry, the top folder otherwise and lib by default", () => {
    expect(scanDirectory("lib/esm/index.js")).toBe("lib/esm");
    expect(scanDirectory("lib/index.js")).toBe("lib");
    expect(scanDirectory("dist/Sui.mjs")).toBe("dist");
    expect(scanDirectory("index.js")).toBe("lib");
    expect(scanDirectory(undefined)).toBe("lib");
  });
});

describe("TEST_SOURCE", () => {
  it("should match test, spec, stub, fixture and mock sources only", () => {
    const matched = [
      "src/a.test.ts",
      "src/a.spec.tsx",
      "src/a.stub.ts",
      "src/__tests__/a.ts",
      "src/__mocks__/a.ts",
      "__fixtures__/a.ts",
    ];
    expect(matched.every(path => TEST_SOURCE.test(path))).toBe(true);
    expect(TEST_SOURCE.test("src/testing/attest.ts")).toBe(false);
  });
});

describe("loadPackageSources", () => {
  it.each([
    ["src" as const, "src/api/command/os/AppCommand.ts"],
    ["internal" as const, "src/internal/app-binder/command/SignCommand.ts"],
    ["api" as const, "src/api/command/Backup/BackupCommand.ts"],
  ])("should map the %s layout back to /<name>/src", (layout, sourcePath) => {
    const files = makeKitPackage({
      dir: DIR,
      name: "@ledgerhq/kit",
      version: "1.0.0",
      layout,
      files: {
        [sourcePath]: "export const A = 1;",
        [layout === "src" ? "index.ts" : "src/index.ts"]: "export {};",
      },
    });
    const pkg = loadPackageSources(createMemoryIo({ files }), installedFrom(files));
    expect(pkg.files.get(`/@ledgerhq/kit/${sourcePath}`)).toBe("export const A = 1;");
    expect(pkg.entry).toBe(
      layout === "src" ? "/@ledgerhq/kit/index.ts" : "/@ledgerhq/kit/src/index.ts",
    );
    expect(pkg).toMatchObject({
      name: "@ledgerhq/kit",
      version: "1.0.0",
      root: "/@ledgerhq/kit",
      mapCount: 2,
    });
  });

  it("should honour sourceRoot, skip escapes and test sources, count empty maps and fall back to shipped files", () => {
    const files = {
      [`${DIR}/package.json`]: manifestJson({
        name: "@ledgerhq/kit",
        version: "2.0.0",
        main: "lib/esm/index.js",
      }),
      [`${DIR}/lib/esm/index.js.map`]: makeSourceMap(["index.ts"], [null], "../../src"),
      [`${DIR}/src/index.ts`]: "export const SHIPPED = true;",
      [`${DIR}/lib/esm/types.js.map`]: makeSourceMap([]),
      [`${DIR}/lib/esm/bare.mjs.map`]: JSON.stringify({ version: 3 }),
      [`${DIR}/lib/esm/escape.js.map`]: makeSourceMap(
        ["../../../../outside.ts", "../../src/a.test.ts"],
        ["x", "y"],
      ),
      [`${DIR}/lib/esm/lost.js.map`]: makeSourceMap(["../../src/lost.ts"], [null]),
      [`${DIR}/lib/esm/node_modules/dep/x.js.map`]: makeSourceMap(["x.ts"], ["ignored"]),
      [`${DIR}/lib/esm/readme.md`]: "not a map",
    };
    const pkg = loadPackageSources(createMemoryIo({ files }), installedFrom(files));
    expect([...pkg.files]).toEqual([
      ["/@ledgerhq/kit/src/index.ts", "export const SHIPPED = true;"],
    ]);
    expect(pkg.entry).toBe("/@ledgerhq/kit/src/index.ts");
    expect(pkg.mapCount).toBe(5);
    expect(pkg.emptyMaps).toBe(2);
    expect(pkg.missingContent).toEqual(["src/lost.ts"]);
  });

  it("should leave the entry undefined when the package declares no entry", () => {
    const files = {
      [`${DIR}/package.json`]: manifestJson({ name: "@ledgerhq/kit", version: "1.0.0" }),
      [`${DIR}/lib/a.js.map`]: makeSourceMap(["../src/a.ts"], ["export {};"]),
    };
    const pkg = loadPackageSources(createMemoryIo({ files }), installedFrom(files));
    expect(pkg.entry).toBeUndefined();
    expect([...pkg.files.keys()]).toEqual(["/@ledgerhq/kit/src/a.ts"]);
  });

  it("should load the shipped src folder when the package has no source map", () => {
    const files = {
      [`${DIR}/package.json`]: manifestJson({
        name: "@mysten/base",
        version: "0.9.1",
        main: "./dist/Base.mjs",
      }),
      [`${DIR}/dist/Base.mjs`]: "export {};",
      [`${DIR}/src/Base.ts`]: "export default class Base {}",
      [`${DIR}/src/Base.test.ts`]: "test",
      [`${DIR}/src/Base.d.ts`]: "declare class Base {}",
    };
    const pkg = loadPackageSources(createMemoryIo({ files }), installedFrom(files, "@mysten/base"));
    expect([...pkg.files]).toEqual([["/@mysten/base/src/Base.ts", "export default class Base {}"]]);
    expect(pkg.mapCount).toBe(0);
  });
});

describe("readSourceTree", () => {
  it("should load TypeScript sources keyed by absolute path and skip tests, declarations and node_modules", () => {
    const io = createMemoryIo({
      files: {
        "/repo/src/a.ts": "a",
        "/repo/src/view.tsx": "view",
        "/repo/src/a.test.ts": "test",
        "/repo/src/__tests__/b.ts": "test",
        "/repo/src/types.d.ts": "declare",
        "/repo/src/node_modules/dep/index.ts": "dep",
        "/repo/src/data.json": "{}",
      },
    });
    expect([...readSourceTree(io, "/repo/src")]).toEqual([
      ["/repo/src/a.ts", "a"],
      ["/repo/src/view.tsx", "view"],
    ]);
  });
});
