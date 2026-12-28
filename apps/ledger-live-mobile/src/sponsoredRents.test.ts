import type AsyncStorageModule from "@react-native-async-storage/async-storage";
import type * as SponsoredRentsModule from "@ledgerhq/live-common/bridge/generic-coin-framework/sponsoredRents";
import type * as MmkvModule from "LLM/storage/mmkvStorageWrapper";
import type * as RestoreModule from "./sponsoredRents";

const KEY = "sponsoredRents";
const SAVED = '[{"rent":{"paymentTxId":"tx-a"}}]';
// Only when they stopped being readable is kept, so they block a rent for a while, not forever.
const UNREADABLE_MARK = /^\[\{"\$unreadableSince":\d+\}\]$/;
// The write runs on a microtask; timers are faked here.
const settle = async () => {
  for (let i = 0; i < 5; i++) await Promise.resolve();
};

type Modules = {
  AsyncStorage: typeof AsyncStorageModule;
  mmkv: typeof MmkvModule.mmkv;
  rents: typeof SponsoredRentsModule;
  restoreSponsoredRents: typeof RestoreModule.restoreSponsoredRents;
};

/** The storage picks its backend once, at first import: a fresh registry lets a test pick it. */
async function load(
  setup: (modules: Omit<Modules, "rents" | "restoreSponsoredRents">) => Promise<void>,
) {
  let modules: Modules | undefined;
  await jest.isolateModulesAsync(async () => {
    const asyncStorageModule = require("@react-native-async-storage/async-storage");
    const AsyncStorage: typeof AsyncStorageModule =
      asyncStorageModule.default ?? asyncStorageModule;
    const { mmkv }: typeof MmkvModule = require("LLM/storage/mmkvStorageWrapper");
    await setup({ AsyncStorage, mmkv });
    modules = {
      AsyncStorage,
      mmkv,
      rents: require("@ledgerhq/live-common/bridge/generic-coin-framework/sponsoredRents"),
      restoreSponsoredRents: require("./sponsoredRents").restoreSponsoredRents,
    };
  });
  if (!modules) throw new Error("modules not loaded");
  return modules;
}

describe("restoreSponsoredRents", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("should keep a value MMKV holds but can't decode from counting as no rents", async () => {
    const { mmkv, rents, restoreSponsoredRents } = await load(async ({ mmkv }) => {
      mmkv.set(KEY, SAVED);
    });
    const getString = jest.mocked(mmkv.getString).getMockImplementation();
    jest
      .mocked(mmkv.getString)
      .mockImplementation(key => (key === KEY ? undefined : getString?.(key)));
    jest.mocked(mmkv.set).mockClear();

    await expect(restoreSponsoredRents()).rejects.toThrow(
      "MMKV holds sponsoredRents but cannot read it",
    );
    await expect(rents.whenRentsRestored()).rejects.toThrow(
      "MMKV holds sponsoredRents but cannot read it",
    );

    await settle();
    expect(mmkv.set).toHaveBeenCalledTimes(1);
    expect(mmkv.set).toHaveBeenCalledWith(KEY, expect.stringMatching(UNREADABLE_MARK));
  });

  it("should keep saved rents that aren't JSON from counting as no rents", async () => {
    const { mmkv, rents, restoreSponsoredRents } = await load(async ({ mmkv }) => {
      mmkv.set(KEY, "{not json");
    });

    await expect(restoreSponsoredRents()).rejects.toThrow(SyntaxError);
    await expect(rents.whenRentsRestored()).rejects.toThrow(SyntaxError);

    await settle();
    expect(mmkv.getString(KEY)).toMatch(UNREADABLE_MARK);
  });

  it("should restore no rents from a missing key, and keep them in MMKV before the storage migration", async () => {
    const { AsyncStorage, mmkv, rents, restoreSponsoredRents } = await load(
      async ({ AsyncStorage }) => {
        // Data left in AsyncStorage keeps the app storage on it until the migration.
        await AsyncStorage.setItem("settings", "{}");
      },
    );

    await restoreSponsoredRents();
    await expect(rents.whenRentsRestored()).resolves.toBeUndefined();

    expect(mmkv.getString(KEY)).toBe("[]");
    expect(await AsyncStorage.getItem(KEY)).toBeNull();
  });
});
