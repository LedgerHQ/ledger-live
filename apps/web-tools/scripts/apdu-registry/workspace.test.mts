import { WorkspaceRootNotFoundError } from "./errors.mts";
import { manifestJson } from "./fixtures/builders.mts";
import { createMemoryIo } from "./fixtures/memoryIo.mts";
import type { InstalledPackage, PackageManifest, WorkspacePackage } from "./types.mts";
import {
  KIT_NAME,
  OS_LEVEL_KIT,
  compareVersions,
  discoverKits,
  findWorkspaceRoot,
  indexInstalledPackages,
  listWorkspacePackages,
  readCatalog,
  readManifest,
  readWorkspaceGlobs,
  resolveFrom,
} from "./workspace.mts";

const YAML = [
  "packages:",
  '  - "apps/*"',
  "  - libs/**",
  "  # - commented/*",
  "  - '!libs/excluded'",
  "",
  "catalog:",
  '  "@ledgerhq/device-management-kit": 1.13.0',
  "  '@ledgerhq/crypto-icons': \"2.0.8\"",
  "  typescript: npm:@typescript/typescript6@^6.0.2 # pinned alias",
  "  # comment line",
  "",
  "catalogs:",
  "  next:",
  "    react: 19.0.0",
  "overrides:",
  '  "@ledgerhq/device-management-kit": 9.9.9',
].join("\n");

function installed(
  name: string,
  version: string,
  dir: string,
  workspace = false,
): InstalledPackage {
  return { name, version, dir, workspace, manifest: { name, version } };
}

describe("findWorkspaceRoot", () => {
  it("should return the first ancestor holding pnpm-workspace.yaml when walking up", () => {
    const io = createMemoryIo({
      files: { "/repo/pnpm-workspace.yaml": "", "/repo/apps/tool/a.ts": "" },
    });
    expect(findWorkspaceRoot(io, "/repo/apps/tool")).toBe("/repo");
  });

  it("should throw WorkspaceRootNotFoundError when no ancestor has the file", () => {
    const io = createMemoryIo({ files: { "/elsewhere/apps/tool/a.ts": "" } });
    expect(() => findWorkspaceRoot(io, "/elsewhere/apps/tool")).toThrow(WorkspaceRootNotFoundError);
  });
});

describe("readWorkspaceGlobs", () => {
  it("should read quoted and unquoted globs and stop at the next top-level key", () => {
    expect(readWorkspaceGlobs(YAML)).toEqual(["apps/*", "libs/**", "!libs/excluded"]);
  });

  it("should return no glob when the packages block is missing", () => {
    expect(readWorkspaceGlobs("catalog:\n  a: 1.0.0\n")).toEqual([]);
  });
});

describe("readCatalog", () => {
  it("should strip quotes and trailing comments and never read catalogs or overrides", () => {
    expect([...readCatalog(YAML)]).toEqual([
      ["@ledgerhq/device-management-kit", "1.13.0"],
      ["@ledgerhq/crypto-icons", "2.0.8"],
      ["typescript", "npm:@typescript/typescript6@^6.0.2"],
    ]);
  });

  it("should return an empty catalog when the block is missing", () => {
    expect(readCatalog("packages:\n  - apps/*\n").size).toBe(0);
  });
});

describe("listWorkspacePackages", () => {
  it("should expand direct and recursive globs, skip build and dependency folders and ignore negations", () => {
    const manifest = (name: string) => manifestJson({ name, version: "1.0.0" });
    const io = createMemoryIo({
      files: {
        "/repo/apps/one/package.json": manifest("one"),
        "/repo/apps/no-manifest/index.ts": "",
        "/repo/libs/package.json": manifest("libs-root"),
        "/repo/libs/deep/nested/package.json": manifest("nested"),
        "/repo/libs/deep/node_modules/dep/package.json": manifest("dep"),
        "/repo/libs/deep/dist/package.json": manifest("dist"),
        "/repo/libs/deep/lib/package.json": manifest("lib"),
        "/repo/libs/deep/lib-es/package.json": manifest("lib-es"),
        "/repo/libs/.cache/package.json": manifest("hidden"),
        "/repo/libs/deep/file.ts": "",
        "/repo/docs/package.json": manifest("docs"),
      },
      dirs: ["/repo/apps/broken/package.json", "/repo/tools/empty"],
    });
    const found = listWorkspacePackages(io, "/repo", [
      "apps/*",
      "libs/**",
      "docs",
      "tools/empty",
      "!libs/deep",
    ]);
    expect(found.map(entry => [entry.dir, entry.manifest.name])).toEqual([
      ["/repo/apps/one", "one"],
      ["/repo/docs", "docs"],
      ["/repo/libs", "libs-root"],
      ["/repo/libs/deep/nested", "nested"],
    ]);
  });
});

describe("readManifest", () => {
  it("should parse package.json and return undefined when it is missing", () => {
    const io = createMemoryIo({
      files: { "/p/package.json": manifestJson({ name: "p", version: "1" }) },
    });
    expect(readManifest(io, "/p")?.name).toBe("p");
    expect(readManifest(io, "/missing")).toBeUndefined();
  });
});

describe("resolveFrom", () => {
  const io = createMemoryIo({
    files: {
      "/repo/node_modules/.pnpm/dep@1/node_modules/dep/package.json": manifestJson({
        name: "dep",
        version: "1",
      }),
      "/repo/apps/tool/src/a.ts": "",
    },
    symlinks: { "/repo/node_modules/dep": "/repo/node_modules/.pnpm/dep@1/node_modules/dep" },
  });

  it("should walk up node_modules and return the real path of the package", () => {
    expect(resolveFrom(io, "/repo/apps/tool/src", "dep")).toBe(
      "/repo/node_modules/.pnpm/dep@1/node_modules/dep",
    );
  });

  it("should return undefined when no ancestor installs the package", () => {
    expect(resolveFrom(io, "/repo/apps/tool", "missing")).toBeUndefined();
  });
});

describe("indexInstalledPackages", () => {
  const files = {
    "/repo/apps/web/package.json": manifestJson({
      name: "@ledgerhq/web",
      version: "0.0.0",
      dependencies: {
        "@ledgerhq/lib": "workspace:*",
        react: "19.0.0",
        "@ledgerhq/missing": "1.0.0",
      },
      devDependencies: { "@shared/dev": "workspace:*" },
    }),
    "/repo/libs/lib/package.json": manifestJson({
      name: "@ledgerhq/lib",
      version: "1.0.0",
      dependencies: { "@ledgerhq/device-signer-kit-zcash": "0.10.0" },
      peerDependencies: { "@ledgerhq/device-management-kit": "^1.0.0" },
      optionalDependencies: { "@ledgerhq/optional": "1.0.0" },
      devDependencies: { "@ledgerhq/never-followed": "1.0.0" },
    }),
    "/repo/libs/dev/package.json": manifestJson({
      name: "@shared/dev",
      version: "1.0.0",
      dependencies: {
        "@ledgerhq/device-signer-kit-zcash": "0.9.0",
        "@ledgerhq/device-management-kit": "1.0.0",
      },
    }),
    "/repo/node_modules/.pnpm/z10/node_modules/@ledgerhq/device-signer-kit-zcash/package.json":
      manifestJson({
        name: "@ledgerhq/device-signer-kit-zcash",
        version: "0.10.0",
      }),
    "/repo/node_modules/.pnpm/z9/node_modules/@ledgerhq/device-signer-kit-zcash/package.json":
      manifestJson({
        name: "@ledgerhq/device-signer-kit-zcash",
        version: "0.9.0",
      }),
    "/repo/node_modules/.pnpm/dmk/node_modules/@ledgerhq/device-management-kit/package.json":
      manifestJson({
        name: "@ledgerhq/device-management-kit",
        version: "1.0.0",
      }),
    "/repo/node_modules/.pnpm/never/node_modules/@ledgerhq/never-followed/package.json":
      manifestJson({
        name: "@ledgerhq/never-followed",
        version: "1.0.0",
      }),
    "/repo/node_modules/react/package.json": manifestJson({ name: "react", version: "19.0.0" }),
  };
  const symlinks = {
    "/repo/apps/web/node_modules/@ledgerhq/lib": "/repo/libs/lib",
    "/repo/apps/web/node_modules/@shared/dev": "/repo/libs/dev",
    "/repo/libs/lib/node_modules/@ledgerhq/device-signer-kit-zcash":
      "/repo/node_modules/.pnpm/z10/node_modules/@ledgerhq/device-signer-kit-zcash",
    "/repo/libs/lib/node_modules/@ledgerhq/device-management-kit":
      "/repo/node_modules/.pnpm/dmk/node_modules/@ledgerhq/device-management-kit",
    "/repo/libs/lib/node_modules/@ledgerhq/never-followed":
      "/repo/node_modules/.pnpm/never/node_modules/@ledgerhq/never-followed",
    "/repo/libs/dev/node_modules/@ledgerhq/device-signer-kit-zcash":
      "/repo/node_modules/.pnpm/z9/node_modules/@ledgerhq/device-signer-kit-zcash",
    "/repo/libs/dev/node_modules/@ledgerhq/device-management-kit":
      "/repo/node_modules/.pnpm/dmk/node_modules/@ledgerhq/device-management-kit",
  };

  it("should walk followed scopes breadth first, keep every version and dedupe by real path", () => {
    const index = indexInstalledPackages(
      createMemoryIo({ files, symlinks }),
      "/repo/apps/web",
      "/repo",
    );
    expect([...index.keys()].sort()).toEqual([
      "@ledgerhq/device-management-kit",
      "@ledgerhq/device-signer-kit-zcash",
      "@ledgerhq/lib",
      "@ledgerhq/web",
      "@shared/dev",
    ]);
    expect(index.get("@ledgerhq/device-signer-kit-zcash")?.map(entry => entry.version)).toEqual([
      "0.10.0",
      "0.9.0",
    ]);
    expect(index.get("@ledgerhq/device-management-kit")).toHaveLength(1);
  });

  it("should flag workspace packages by their location", () => {
    const index = indexInstalledPackages(
      createMemoryIo({ files, symlinks }),
      "/repo/apps/web",
      "/repo",
    );
    expect(index.get("@ledgerhq/lib")?.[0].workspace).toBe(true);
    expect(index.get("@ledgerhq/device-management-kit")?.[0].workspace).toBe(false);
  });

  it("should return an empty index when the start directory has no package.json", () => {
    const io = createMemoryIo({ dirs: ["/repo/apps/empty"] });
    expect(indexInstalledPackages(io, "/repo/apps/empty", "/repo").size).toBe(0);
  });
});

describe("KIT_NAME and OS_LEVEL_KIT", () => {
  it("should accept DMK, dmk-*, contacts, signer and trusted-app kits only", () => {
    const accepted = [
      "@ledgerhq/device-management-kit",
      "@ledgerhq/dmk-ledger-wallet",
      "@ledgerhq/device-contacts-kit",
      "@ledgerhq/device-signer-kit-solana",
      "@ledgerhq/device-trusted-app-kit-ledger-keyring-protocol",
    ];
    const rejected = [
      "@ledgerhq/device-transport-kit-web-hid",
      "@ledgerhq/context-module",
      "@ledgerhq/signer-utils",
      "@ledgerhq/device-management-kit-extra",
    ];
    expect(accepted.every(name => KIT_NAME.test(name))).toBe(true);
    expect(rejected.some(name => KIT_NAME.test(name))).toBe(false);
  });

  it("should treat DMK and dmk-* kits as OS level but not contacts or signer kits", () => {
    expect(OS_LEVEL_KIT.test("@ledgerhq/device-management-kit")).toBe(true);
    expect(OS_LEVEL_KIT.test("@ledgerhq/dmk-ledger-wallet")).toBe(true);
    expect(OS_LEVEL_KIT.test("@ledgerhq/device-contacts-kit")).toBe(false);
    expect(OS_LEVEL_KIT.test("@ledgerhq/device-signer-kit-ethereum")).toBe(false);
  });
});

describe("compareVersions", () => {
  it("should compare numerically", () => {
    expect(["0.10.0", "0.9.0", "1.0.0"].sort(compareVersions)).toEqual([
      "0.9.0",
      "0.10.0",
      "1.0.0",
    ]);
  });
});

describe("discoverKits", () => {
  const SOLANA = "@ledgerhq/device-signer-kit-solana";
  const ETH = "@ledgerhq/device-signer-kit-ethereum";
  const CONTACTS = "@ledgerhq/device-contacts-kit";
  const ZCASH = "@ledgerhq/device-signer-kit-zcash";
  const ALEO = "@ledgerhq/device-signer-kit-aleo";
  const TRUSTED = "@ledgerhq/device-trusted-app-kit-new";

  function workspacePackage(dir: string, manifest: Partial<PackageManifest>): WorkspacePackage {
    const name = `@ledgerhq/${dir.split("/").pop() as string}`;
    return { dir, manifest: { name, version: "1.0.0", ...manifest } };
  }

  const workspacePackages = [
    workspacePackage("/repo/libs/signer-solana", {
      dependencies: { [SOLANA]: "catalog:", react: "19.0.0" },
    }),
    workspacePackage("/repo/libs/signer-zcash", { dependencies: { [ZCASH]: "0.10.0" } }),
    workspacePackage("/repo/libs/signer-eth", {
      dependencies: { [ETH]: "catalog:", [ALEO]: "catalog:" },
      devDependencies: { [CONTACTS]: "^0.5.0" },
    }),
    workspacePackage("/repo/libs/outside", {
      peerDependencies: { [TRUSTED]: "^1.0.0", [SOLANA]: "catalog:" },
      optionalDependencies: { "@ledgerhq/dmk-new": "1.0.0" },
    }),
  ];
  const catalog = new Map([
    [SOLANA, "1.16.0"],
    [ETH, "1.18.3"],
    [ALEO, "0.4.0"],
    ["@ledgerhq/dmk-new", "1.0.0"],
  ]);
  const index = new Map<string, InstalledPackage[]>([
    [
      "@ledgerhq/signer-solana",
      [installed("@ledgerhq/signer-solana", "1.0.0", "/repo/libs/signer-solana", true)],
    ],
    [
      "@ledgerhq/signer-zcash",
      [installed("@ledgerhq/signer-zcash", "1.0.0", "/repo/libs/signer-zcash", true)],
    ],
    [
      "@ledgerhq/signer-eth",
      [installed("@ledgerhq/signer-eth", "1.0.0", "/repo/libs/signer-eth", true)],
    ],
    [SOLANA, [installed(SOLANA, "1.15.0", "/store/solana")]],
    [ZCASH, [installed(ZCASH, "0.10.0", "/store/zcash")]],
    [ETH, [installed(ETH, "1.18.3", "/store/eth-new"), installed(ETH, "1.9.0", "/store/eth-old")]],
    [CONTACTS, [installed(CONTACTS, "0.5.0", "/store/contacts")]],
    [ALEO, [installed(ALEO, "0.4.0", "/store/aleo")]],
    [
      "@ledgerhq/context-module",
      [installed("@ledgerhq/context-module", "2.9.0", "/store/context")],
    ],
  ]);
  const io = createMemoryIo({
    files: {
      "/store/solana/package.json": manifestJson({ name: SOLANA, version: "1.15.0" }),
      "/store/zcash/package.json": manifestJson({ name: ZCASH, version: "0.10.0" }),
      "/store/eth-new/package.json": manifestJson({ name: ETH, version: "1.18.3" }),
      "/store/contacts/package.json": manifestJson({ name: CONTACTS, version: "0.4.0" }),
    },
    symlinks: {
      "/repo/libs/signer-solana/node_modules/@ledgerhq/device-signer-kit-solana": "/store/solana",
      "/repo/libs/signer-zcash/node_modules/@ledgerhq/device-signer-kit-zcash": "/store/zcash",
      "/repo/libs/signer-eth/node_modules/@ledgerhq/device-signer-kit-ethereum": "/store/eth-new",
      "/repo/libs/signer-eth/node_modules/@ledgerhq/device-contacts-kit": "/store/contacts",
    },
  });
  const run = (strict: boolean) =>
    discoverKits({
      io,
      root: "/repo",
      workspacePackages,
      catalog,
      index,
      strict,
      shipsCommands: () => false,
    });

  it("should keep the highest installed version of each kit and warn about several versions", () => {
    const { kits, findings } = run(false);
    expect(kits.map(kit => `${kit.name}@${kit.version}`)).toEqual([
      `${CONTACTS}@0.5.0`,
      `${ALEO}@0.4.0`,
      `${ETH}@1.18.3`,
      `${SOLANA}@1.15.0`,
      `${ZCASH}@0.10.0`,
    ]);
    expect(findings.filter(finding => finding.code === "multiple-versions")).toEqual([
      expect.objectContaining({
        level: "warning",
        origin: ETH,
        message: expect.stringContaining("1.9.0, 1.18.3"),
      }),
    ]);
  });

  it("should warn with the exact devDependency line when a declared kit is not installed", () => {
    const missing = run(true).findings.filter(finding => finding.code === "kit-not-installed");
    expect(missing).toEqual([
      expect.objectContaining({
        origin: TRUSTED,
        message: expect.stringContaining(
          `declared by libs/outside but is not installed for web-tools: add "${TRUSTED}": "^1.0.0"`,
        ),
      }),
      expect.objectContaining({
        level: "warning",
        origin: "@ledgerhq/dmk-new",
        file: "apps/web-tools/package.json",
        message: expect.stringContaining(
          'add "@ledgerhq/dmk-new": "catalog:" to apps/web-tools devDependencies',
        ),
      }),
    ]);
  });

  it("should report a stale catalog install per declaration and skip ranges, matches and unresolved kits", () => {
    const stale = run(false).findings.filter(finding => finding.code === "stale-install");
    expect(stale).toEqual([
      expect.objectContaining({
        level: "warning",
        origin: SOLANA,
        file: "libs/signer-solana/package.json",
        message: `${SOLANA} installed 1.15.0 for @ledgerhq/signer-solana, expected 1.16.0: run pnpm install`,
      }),
    ]);
  });

  it("should report a stale pinned install when the pin differs", () => {
    const pinned = workspacePackage("/repo/libs/signer-zcash", {
      dependencies: { [ZCASH]: "0.11.0" },
    });
    const { findings } = discoverKits({
      io,
      root: "/repo",
      workspacePackages: [pinned],
      catalog,
      index,
      strict: true,
      shipsCommands: () => false,
    });
    expect(findings).toEqual(
      [
        expect.objectContaining({ level: "error", code: "stale-install", origin: ZCASH }),
        expect.objectContaining({ code: "multiple-versions" }),
      ].reverse(),
    );
  });

  describe("by shape", () => {
    const DMK = "@ledgerhq/device-management-kit";
    const RENAMED = "@ledgerhq/renamed-kit";
    const TRANSPORT = "@ledgerhq/device-transport-kit-web-hid";
    const UNRELATED = "@ledgerhq/unrelated";
    const DECLARED = "@ledgerhq/declared-kit";
    const DECLARED_TRANSPORT = "@ledgerhq/device-transport-kit-ble";
    const UNRESOLVED = "@ledgerhq/unresolved-kit";
    const withDmk = (name: string, version: string, dir: string, peer = false) => ({
      ...installed(name, version, dir),
      manifest: {
        name,
        version,
        ...(peer
          ? { peerDependencies: { [DMK]: "^1.0.0" } }
          : { dependencies: { [DMK]: "1.13.0" } }),
      },
    });
    const declarer = workspacePackage("/repo/apps/mobile", {
      dependencies: {
        [DECLARED]: "catalog:",
        [DECLARED_TRANSPORT]: "1.0.0",
        [UNRESOLVED]: "1.0.0",
        "@ledgerhq/shared-thing": "workspace:*",
        react: "19.0.0",
        [RENAMED]: "catalog:",
      },
    });
    const shapedIndex = new Map<string, InstalledPackage[]>([
      [
        RENAMED,
        [
          withDmk(RENAMED, "1.0.0", "/store/renamed-old"),
          withDmk(RENAMED, "2.0.0", "/store/renamed", true),
        ],
      ],
      [TRANSPORT, [withDmk(TRANSPORT, "1.2.4", "/store/transport")]],
      [UNRELATED, [installed(UNRELATED, "1.0.0", "/store/unrelated")]],
      [
        "@ledgerhq/live-signer",
        [{ ...withDmk("@ledgerhq/live-signer", "1.0.0", "/repo/libs/signer"), workspace: true }],
      ],
      ["@ledgerhq/mobile", [installed("@ledgerhq/mobile", "1.0.0", "/repo/apps/mobile", true)]],
    ]);
    const shapedIo = createMemoryIo({
      files: {
        "/store/declared/package.json": manifestJson({
          name: DECLARED,
          version: "0.3.0",
          dependencies: { [DMK]: "1.13.0" },
        }),
        "/store/ble/package.json": manifestJson({
          name: DECLARED_TRANSPORT,
          version: "1.0.0",
          peerDependencies: { [DMK]: "^1.0.0" },
        }),
        "/store/renamed/package.json": manifestJson({ name: RENAMED, version: "1.0.0" }),
      },
      symlinks: {
        "/repo/apps/mobile/node_modules/@ledgerhq/declared-kit": "/store/declared",
        "/repo/apps/mobile/node_modules/@ledgerhq/device-transport-kit-ble": "/store/ble",
        "/repo/apps/mobile/node_modules/@ledgerhq/renamed-kit": "/store/renamed",
      },
    });
    const shipsCommands = jest.fn(
      (pkg: InstalledPackage) => pkg.name === RENAMED || pkg.name === DECLARED,
    );
    const discovered = discoverKits({
      io: shapedIo,
      root: "/repo",
      workspacePackages: [declarer, workspacePackage("/repo/libs/shared-thing", {})],
      catalog: new Map([
        [RENAMED, "2.0.0"],
        [DECLARED, "0.3.0"],
      ]),
      index: shapedIndex,
      strict: false,
      shipsCommands,
    });

    it("should read an installed package that depends on DMK and ships commands, whatever its name", () => {
      expect(discovered.kits.map(kit => `${kit.name}@${kit.version}`)).toEqual([
        `${RENAMED}@2.0.0`,
      ]);
    });

    it("should probe each published DMK dependent once and never workspace or unrelated packages", () => {
      expect(shipsCommands.mock.calls.map(([pkg]) => pkg.name)).toEqual([
        RENAMED,
        TRANSPORT,
        DECLARED,
        DECLARED_TRANSPORT,
      ]);
    });

    it("should warn when a declared package that ships commands is not installed for web-tools", () => {
      expect(discovered.findings).toEqual([
        expect.objectContaining({ code: "multiple-versions", origin: RENAMED }),
        expect.objectContaining({
          code: "kit-not-installed",
          origin: DECLARED,
          message: expect.stringContaining(`add "${DECLARED}": "catalog:"`),
        }),
        expect.objectContaining({
          code: "stale-install",
          origin: RENAMED,
          message: expect.stringContaining("installed 1.0.0 for @ledgerhq/mobile, expected 2.0.0"),
        }),
      ]);
    });
  });

  it("should raise stale installs as errors only in strict mode", () => {
    const levels = (strict: boolean) =>
      run(strict)
        .findings.filter(finding => finding.code === "stale-install")
        .map(finding => finding.level);
    expect(levels(true)).toEqual(["error"]);
    expect(levels(false)).toEqual(["warning"]);
  });
});
