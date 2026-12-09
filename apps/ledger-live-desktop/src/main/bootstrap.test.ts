import { liveAppStorageKey } from "@ledgerhq/live-common/wallet-api/storageKey";
import { CHANNELS } from "~/bridge/contract";

type StoredValues = Record<string, unknown>;

const mockStoredFiles: Record<string, StoredValues> = {};
const mockUnreadableFiles = new Set<string>();

// jest maps `electron-store` to this mock too, so its Store class is the default export.
jest.mock("electron", () => ({
  __esModule: true,
  default: jest.fn().mockImplementation(({ name }: { name: string }) => {
    if (mockUnreadableFiles.has(name)) throw new Error(`cannot decrypt ${name}.json`);
    const instance = {
      store: { ...mockStoredFiles[name] } as StoredValues,
      set: jest.fn((key: string | StoredValues, value?: unknown) => {
        if (typeof key === "string") instance.store[key] = value;
        else Object.assign(instance.store, key);
      }),
      clear: jest.fn(() => {
        for (const key of Object.keys(instance.store)) delete instance.store[key];
      }),
    };
    return instance;
  }),
  app: {
    getPath: jest.fn((name: string) => `/tmp/${name}`),
    getLocale: jest.fn(() => "en-US"),
    getSystemLocale: jest.fn(() => "en-US"),
    dirname: "/tmp/app",
  },
  ipcMain: {
    on: jest.fn(),
    handle: jest.fn(),
  },
}));

const TOKEN = '{"accessToken":"secret"}';

function loadBootstrapWithToken() {
  process.env.CARD_SESSION_BOOTSTRAP = TOKEN;
  let bootstrap!: typeof import("./bootstrap");
  let electron!: typeof import("electron");
  let Store!: typeof import("electron-store");
  jest.isolateModules(() => {
    electron = require("electron");
    Store = require("electron-store").default;
    bootstrap = require("./bootstrap");
  });
  const handlers = new Map(
    jest.mocked(electron.ipcMain.handle).mock.calls.map(([channel, handler]) => [channel, handler]),
  );
  const invoke = (channel: string, ...args: unknown[]) =>
    handlers.get(channel)!({} as Electron.IpcMainInvokeEvent, ...args);
  const takeCardSession = () => invoke(CHANNELS.cardSessionBootstrap);
  const storeNamed = (name: string) => {
    const { calls, results } = jest.mocked(Store).mock;
    return results[calls.findIndex(([options]) => options?.name === name)].value;
  };
  const liveAppStore = () => storeNamed("lld-live-app");
  const legacyStore = () => storeNamed("lld");
  const openedStores = () => jest.mocked(Store).mock.calls.map(([options]) => options?.name);
  return {
    buildBootstrap: bootstrap.buildBootstrap,
    migratedKey: bootstrap.LEGACY_VALUES_MIGRATED_KEY,
    takeCardSession,
    invoke,
    liveAppStore,
    legacyStore,
    openedStores,
  };
}

describe("bootstrap", () => {
  const playwrightRun = process.env.PLAYWRIGHT_RUN;

  afterEach(() => {
    for (const name of Object.keys(mockStoredFiles)) delete mockStoredFiles[name];
    mockUnreadableFiles.clear();
    delete process.env.CARD_SESSION_BOOTSTRAP;
    delete process.env.Card_Session_Bootstrap;
    if (playwrightRun === undefined) delete process.env.PLAYWRIGHT_RUN;
    else process.env.PLAYWRIGHT_RUN = playwrightRun;
  });

  it("should take CARD_SESSION_BOOTSTRAP out of the main process env at startup", () => {
    loadBootstrapWithToken();

    expect(process.env).not.toHaveProperty("CARD_SESSION_BOOTSTRAP");
  });

  it("should keep CARD_SESSION_BOOTSTRAP out of the snapshot env", () => {
    const { env } = loadBootstrapWithToken().buildBootstrap();

    expect(env).not.toHaveProperty("CARD_SESSION_BOOTSTRAP");
    expect(env.NODE_ENV).toBe(process.env.NODE_ENV);
  });

  it("should keep CARD_SESSION_BOOTSTRAP out of the snapshot env whatever its case", () => {
    process.env.Card_Session_Bootstrap = TOKEN;
    const { buildBootstrap } = loadBootstrapWithToken();

    expect(process.env).not.toHaveProperty("Card_Session_Bootstrap");
    expect(buildBootstrap().env).not.toHaveProperty("Card_Session_Bootstrap");
  });

  it("should not hand the card session over when the dev/E2E gate is closed", async () => {
    delete process.env.PLAYWRIGHT_RUN;

    expect(await loadBootstrapWithToken().takeCardSession()).toBeNull();
  });

  it.each(["0", "false"])("should keep the gate closed when PLAYWRIGHT_RUN is %p", async value => {
    process.env.PLAYWRIGHT_RUN = value;

    expect(await loadBootstrapWithToken().takeCardSession()).toBeNull();
  });

  it("should hand the card session over on every renderer load in an E2E run", async () => {
    process.env.PLAYWRIGHT_RUN = "true";
    const { takeCardSession } = loadBootstrapWithToken();

    expect(await takeCardSession()).toBe(TOKEN);
    expect(await takeCardSession()).toBe(TOKEN);
  });

  it("should hand the app folder to the preload", () => {
    expect(loadBootstrapWithToken().buildBootstrap().appDirname).toBe("/tmp/app");
  });

  it("should persist a renderer store write", () => {
    const { invoke, liveAppStore } = loadBootstrapWithToken();

    invoke(CHANNELS.storeSet, "a.b", 1);

    expect(liveAppStore().set).toHaveBeenCalledWith("a.b", 1);
  });

  it("should fail the renderer store write when main cannot persist it", () => {
    const { invoke, liveAppStore } = loadBootstrapWithToken();
    invoke(CHANNELS.storeSet, "a", 1);
    jest.mocked(liveAppStore().set).mockImplementationOnce(() => {
      throw new Error("EACCES");
    });

    expect(() => invoke(CHANNELS.storeSet, "a", 2)).toThrow("EACCES");
  });

  it("should not open the legacy store again once its values are migrated", () => {
    mockStoredFiles["lld-live-app"] = { legacyLiveAppValuesMigrated: true };
    const { buildBootstrap, invoke, liveAppStore, openedStores } = loadBootstrapWithToken();
    const snapshot = buildBootstrap();

    invoke(CHANNELS.storeSet, "liveapp:acme:x", "mine");

    expect(snapshot.liveAppStore).toBe(liveAppStore().store);
    expect(snapshot).not.toHaveProperty("store");
    expect(liveAppStore().set).toHaveBeenCalledWith("liveapp:acme:x", "mine");
    expect(openedStores()).toEqual(["lld-live-app"]);
  });

  it("should replace the Live App store with the migration marker alone, in one write, on a store clear", () => {
    mockStoredFiles["lld-live-app"] = { "liveapp:acme:x": "mine" };
    const { invoke, liveAppStore, openedStores, migratedKey } = loadBootstrapWithToken();

    invoke(CHANNELS.storeClear);

    expect(liveAppStore().store).toEqual({ [migratedKey]: true });
    expect(liveAppStore().clear).not.toHaveBeenCalled();
    expect(liveAppStore().set).not.toHaveBeenCalled();
    expect(openedStores()).toEqual(["lld-live-app"]);
  });

  it("should leave a nested legacy value untouched when a Live App writes after the upgrade", () => {
    const legacy = { acme: { theme: "dark" }, "protect-prod-SUBSCRIPTION_STATE": "BACKUP_DONE" };
    mockStoredFiles.lld = legacy;
    const { buildBootstrap, invoke, legacyStore } = loadBootstrapWithToken();
    buildBootstrap();

    invoke(CHANNELS.storeSet, liveAppStorageKey("acme", "theme"), "light");

    expect(legacyStore().set).not.toHaveBeenCalled();
    expect(legacyStore().store).toEqual(legacy);
  });

  it("should move the Recover legacy values to their current keys at the first bootstrap", () => {
    mockStoredFiles.lld = {
      "protect-prod-SUBSCRIPTION_STATE": "BACKUP_DONE",
      "protect-prod-DISPLAY_BANNER": "false",
      "acme-theme": "dark",
    };
    const { buildBootstrap, migratedKey } = loadBootstrapWithToken();

    expect(buildBootstrap().liveAppStore).toEqual({
      [liveAppStorageKey("protect-prod", "SUBSCRIPTION_STATE")]: "BACKUP_DONE",
      [liveAppStorageKey("protect-prod", "DISPLAY_BANNER")]: "false",
      [migratedKey]: true,
    });
  });

  it("should not move the legacy values again once they are migrated", () => {
    mockStoredFiles.lld = { "protect-prod-SUBSCRIPTION_STATE": "BACKUP_DONE" };
    mockStoredFiles["lld-live-app"] = { legacyLiveAppValuesMigrated: true };
    const { buildBootstrap } = loadBootstrapWithToken();

    expect(buildBootstrap().liveAppStore).toEqual({ legacyLiveAppValuesMigrated: true });
  });

  it("should not bring legacy values back after a reset that left the legacy file", () => {
    mockStoredFiles.lld = { "protect-prod-SUBSCRIPTION_STATE": "BACKUP_DONE" };
    const { buildBootstrap, invoke, migratedKey } = loadBootstrapWithToken();
    buildBootstrap();

    invoke(CHANNELS.storeClear);

    expect(buildBootstrap().liveAppStore).toEqual({ [migratedKey]: true });
  });

  it("should still bootstrap, and retry at the next launch, when the legacy file is unreadable", () => {
    mockUnreadableFiles.add("lld");
    const { buildBootstrap } = loadBootstrapWithToken();

    expect(buildBootstrap().liveAppStore).toEqual({});
  });

  it("should clear only the legacy store on a legacy clear", () => {
    const { buildBootstrap, invoke, liveAppStore, legacyStore } = loadBootstrapWithToken();
    buildBootstrap();

    invoke(CHANNELS.storeClearLegacy);

    expect(legacyStore().clear).toHaveBeenCalledTimes(1);
    expect(liveAppStore().clear).not.toHaveBeenCalled();
  });
});
