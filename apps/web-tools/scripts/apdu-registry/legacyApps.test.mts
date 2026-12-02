import { posix } from "node:path";
import { CRYPTO_CURRENCIES_REGISTRY } from "@domain/entity-currency-crypto";
import { createNodeIo } from "./io.mts";
import {
  HW_APP_DEVICE_APPS,
  LEGACY_APPS_FILE,
  LEGACY_OS_SOURCES,
  LEGACY_PACKAGES_DIR,
} from "./legacyApps.mts";
import { findWorkspaceRoot, resolveFrom } from "./workspace.mts";

const io = createNodeIo();
const root = findWorkspaceRoot(io, process.cwd());
const packagesDir = posix.join(root, LEGACY_PACKAGES_DIR);
const WEB_TOOLS = posix.join(root, "apps/web-tools");
const LEDGER_SYNC_PACKAGE = "@ledgerhq/hw-ledger-key-ring-protocol";
const DECLARED_APP_NAME = /export declare const TRUSTCHAIN_APP_NAME = "([^"]+)";/;

function declaredLedgerSyncAppName(): string | undefined {
  const dir = resolveFrom(io, WEB_TOOLS, LEDGER_SYNC_PACKAGE) as string;
  return DECLARED_APP_NAME.exec(io.readText(posix.join(dir, "lib/ApduDevice.d.ts")) ?? "")?.[1];
}

const LEDGER_SYNC_APP = declaredLedgerSyncAppName();
const NON_CURRENCY_APPS: ReadonlySet<string | undefined> = new Set(["Exchange", LEDGER_SYNC_APP]);

describe("legacyApps against the checked-out repository", () => {
  it("should map every hw-* package directory", () => {
    const hwDirs = io
      .listDir(packagesDir)
      .filter(name => name.startsWith("hw-") && io.isDirectory(posix.join(packagesDir, name)));
    expect(hwDirs.filter(name => !(name in HW_APP_DEVICE_APPS))).toEqual([]);
  });

  it("should map only checked-out directories or packages installed for web-tools", () => {
    const missing = Object.keys(HW_APP_DEVICE_APPS).filter(
      name =>
        !io.isDirectory(posix.join(packagesDir, name)) &&
        resolveFrom(io, WEB_TOOLS, `@ledgerhq/${name}`) === undefined,
    );
    expect(missing).toEqual([]);
  });

  it("should use the Ledger Sync app name that its device library declares", () => {
    expect(HW_APP_DEVICE_APPS["hw-ledger-key-ring-protocol"]).toEqual([LEDGER_SYNC_APP]);
  });

  it("should only use device app names that a currency declares as managerAppName", () => {
    const managerAppNames = new Set(
      Object.values(CRYPTO_CURRENCIES_REGISTRY).map(currency => currency.managerAppName),
    );
    const unknown = Object.values(HW_APP_DEVICE_APPS)
      .flatMap(apps => (apps === "os" ? [] : [...apps]))
      .filter(app => !NON_CURRENCY_APPS.has(app) && !managerAppNames.has(app));
    expect(unknown).toEqual([]);
  });

  it("should point every OS source at an existing directory", () => {
    const missing = LEGACY_OS_SOURCES.filter(source => !io.isDirectory(posix.join(root, source)));
    expect(missing).toEqual([]);
  });

  it("should name its own path in LEGACY_APPS_FILE", () => {
    expect(io.exists(posix.join(root, LEGACY_APPS_FILE))).toBe(true);
  });
});
