import {
  buildWebviewLocalStorageSeedScript,
  webviewLocalStorageSeedStore,
} from "./webviewLocalStorageSeed";

type Storage = Map<string, string>;

function runInPage(
  script: string | undefined,
  hostname: string,
  storage: Storage = new Map(),
  setItem = (key: string, value: string) => void storage.set(key, value),
) {
  expect(script).toBeDefined();
  const window = {
    location: { hostname },
    localStorage: { setItem, removeItem: (key: string) => void storage.delete(key) },
  };
  new Function("window", String(script))(window);
  return Object.fromEntries(storage);
}

const seed = { hostnamePrefix: "perps.", entries: { firstTimeDone: "true", accountId: 'a"b' } };

describe("buildWebviewLocalStorageSeedScript", () => {
  it("returns no script without seeds", () => {
    expect(buildWebviewLocalStorageSeedScript([])).toBeUndefined();
  });

  it("writes the entries on a host with the prefix", () => {
    const script = buildWebviewLocalStorageSeedScript([seed]);
    expect(runInPage(script, "perps.live.ledger-test.com")).toEqual(seed.entries);
  });

  it("leaves a host not starting with the prefix untouched", () => {
    const script = buildWebviewLocalStorageSeedScript([seed]);
    expect(runInPage(script, "swap.perps.ledger-test.com")).toEqual({});
  });

  it("ignores a seed with an empty prefix", () => {
    const script = buildWebviewLocalStorageSeedScript([{ ...seed, hostnamePrefix: "" }]);
    expect(runInPage(script, "swap.ledger-test.com")).toEqual({});
  });

  it("applies every seed whose prefix matches", () => {
    const other = { hostnamePrefix: "swap.", entries: { swapKey: "1" } };
    const script = buildWebviewLocalStorageSeedScript([other, seed]);
    expect(runInPage(script, "perps.live.ledger-test.com")).toEqual(seed.entries);
  });

  it("removes the keys an earlier seed wrote", () => {
    const storage: Storage = new Map([
      ["perpsFeatureFlagOverrides", "{}"],
      ["liveAppKey", "kept"],
    ]);
    const script = buildWebviewLocalStorageSeedScript([
      { ...seed, removedKeys: ["perpsFeatureFlagOverrides"] },
    ]);
    expect(runInPage(script, "perps.live.ledger-test.com", storage)).toEqual({
      liveAppKey: "kept",
      ...seed.entries,
    });
  });

  it("applies a removal seed, then a write seed, for one prefix", () => {
    const storage: Storage = new Map([
      ["perpsFeatureFlagOverrides", "{}"],
      ["liveAppKey", "kept"],
    ]);
    const script = buildWebviewLocalStorageSeedScript([
      { hostnamePrefix: "perps.", entries: {}, removedKeys: ["perpsFeatureFlagOverrides"] },
      seed,
      { hostnamePrefix: "swap.", entries: { swapKey: "1" } },
    ]);
    expect(runInPage(script, "perps.live.ledger-test.com", storage)).toEqual({
      liveAppKey: "kept",
      ...seed.entries,
    });
  });

  it("does not throw when the page blocks localStorage", () => {
    const script = buildWebviewLocalStorageSeedScript([seed]);
    const blocked = () => {
      throw new Error("SecurityError");
    };
    expect(runInPage(script, "perps.live.ledger-test.com", new Map(), blocked)).toEqual({});
  });
});

describe("webviewLocalStorageSeedStore", () => {
  it("returns the seeds it last received", () => {
    webviewLocalStorageSeedStore.replace([seed]);
    expect(webviewLocalStorageSeedStore.get()).toEqual([seed]);
    webviewLocalStorageSeedStore.replace([]);
    expect(webviewLocalStorageSeedStore.get()).toEqual([]);
  });
});
