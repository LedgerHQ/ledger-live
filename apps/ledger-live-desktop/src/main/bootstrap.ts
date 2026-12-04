import os from "node:os";
import { app, ipcMain } from "electron";
import Store from "electron-store";
import { log } from "@ledgerhq/logs";
import { pickLegacyValuesToMigrate } from "@ledgerhq/live-common/wallet-api/legacyStorageMigration";
import { BOOTSTRAP_VERSION, CHANNELS, type Bootstrap } from "~/bridge/contract";
import { getDistributionChannel } from "~/helpers/distributionChannel";
import { isPlaywrightRun } from "./isPlaywrightRun";

const stores = new Map<string, Store>();

// Lazy: built before setUserDataPath(), it would open a second, empty store.
function getStore(name: string): Store {
  let store = stores.get(name);
  if (!store) {
    store = new Store({ name, encryptionKey: "this_only_obfuscates" });
    stores.set(name, store);
  }
  return store;
}

const getLegacyStore = () => getStore("lld");
const getLiveAppStore = () => getStore("lld-live-app");

// Outside `liveapp:`, so no Live App can set it. A reset sets it so an uncleared legacy file stays unread.
export const LEGACY_VALUES_MIGRATED_KEY = "legacyLiveAppValuesMigrated";

function migrateLegacyLiveAppValues(): void {
  try {
    const liveAppStore = getLiveAppStore();
    if (liveAppStore.store[LEGACY_VALUES_MIGRATED_KEY] === true) return;
    const values = pickLegacyValuesToMigrate(getLegacyStore().store, liveAppStore.store);
    liveAppStore.set({ ...values, [LEGACY_VALUES_MIGRATED_KEY]: true });
  } catch (error) {
    log("store", "could not migrate the legacy Live App values", error);
  }
}

const CARD_SESSION_BOOTSTRAP = "CARD_SESSION_BOOTSTRAP";

const isCardSessionKey = (key: string) => key.toUpperCase() === CARD_SESSION_BOOTSTRAP;

// At module load, before any child process inherits the environment.
const cardSessionBootstrap = process.env[CARD_SESSION_BOOTSTRAP] || null;
for (const key of Object.keys(process.env)) {
  if (isCardSessionKey(key)) delete process.env[key];
}

export function buildBootstrap(): Bootstrap {
  migrateLegacyLiveAppValues();
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([key]) => !isCardSessionKey(key)),
  );
  return {
    version: BOOTSTRAP_VERSION,
    env,
    os: {
      type: os.type(),
      release: os.release(),
      platform: os.platform(),
      hostname: os.hostname(),
    },
    paths: {
      userData: app.getPath("userData"),
      home: app.getPath("home"),
    },
    appDirname: app.dirname ?? "",
    distributionChannel: getDistributionChannel(),
    liveAppStore: getLiveAppStore().store as Record<string, unknown>,
  };
}

// Synchronous: the renderer reads these values at module evaluation.
ipcMain.on(CHANNELS.bootstrap, event => {
  event.returnValue = buildBootstrap();
});

ipcMain.handle(CHANNELS.storeSet, (_event, key: string, value: unknown) => {
  getLiveAppStore().set(key, value);
});

// One write: a reset that stopped between clearing and marking would let legacy values back in.
ipcMain.handle(CHANNELS.storeClear, () => {
  getLiveAppStore().store = { [LEGACY_VALUES_MIGRATED_KEY]: true };
});

ipcMain.handle(CHANNELS.storeClearLegacy, () => {
  getLegacyStore().clear();
});

// Same gate as bootstrapCardSession in the renderer.
ipcMain.handle(CHANNELS.cardSessionBootstrap, () => {
  if (!__DEV__ && !isPlaywrightRun()) return null;
  return cardSessionBootstrap;
});
