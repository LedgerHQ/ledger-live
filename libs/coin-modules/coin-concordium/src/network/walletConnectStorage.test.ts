import { createWalletConnectStorage, type StringKeyValueStore } from "./walletConnectStorage";

const createMemoryStore = () => {
  const map = new Map<string, string>();
  const store: StringKeyValueStore = {
    getAllKeys: () => [...map.keys()],
    getString: key => map.get(key),
    set: (key, value) => map.set(key, value),
    remove: key => map.delete(key),
  };
  return { map, store };
};

describe("createWalletConnectStorage", () => {
  it("stores values as JSON strings and reads them back as objects", async () => {
    const { map, store } = createMemoryStore();
    const storage = createWalletConnectStorage(store);

    await storage.setItem("wc@2:client:0.3//session", [{ topic: "abc", expiry: 1 }]);

    expect(map.get("wc@2:client:0.3//session")).toBe('[{"topic":"abc","expiry":1}]');
    await expect(storage.getItem("wc@2:client:0.3//session")).resolves.toEqual([
      { topic: "abc", expiry: 1 },
    ]);
  });

  it("round-trips bigints like the default WalletConnect storage", async () => {
    const { map, store } = createMemoryStore();
    const storage = createWalletConnectStorage(store);

    await storage.setItem("key", { amount: 12345678901234567890n });

    expect(map.get("key")).toBe('{"amount":"12345678901234567890n"}');
    await expect(storage.getItem("key")).resolves.toEqual({ amount: 12345678901234567890n });
  });

  it("keeps strings as they are", async () => {
    const { map, store } = createMemoryStore();
    const storage = createWalletConnectStorage(store);

    await storage.setItem("key", "plain");

    expect(map.get("key")).toBe("plain");
    await expect(storage.getItem("key")).resolves.toBe("plain");
  });

  it("returns undefined for a missing key", async () => {
    const storage = createWalletConnectStorage(createMemoryStore().store);

    await expect(storage.getItem("missing")).resolves.toBeUndefined();
  });

  it("lists keys and entries, and removes items", async () => {
    const storage = createWalletConnectStorage(createMemoryStore().store);
    await storage.setItem("a", { n: 1 });
    await storage.setItem("b", ["x"]);

    await expect(storage.getKeys()).resolves.toEqual(["a", "b"]);
    await expect(storage.getEntries()).resolves.toEqual([
      ["a", { n: 1 }],
      ["b", ["x"]],
    ]);

    await storage.removeItem("a");

    await expect(storage.getKeys()).resolves.toEqual(["b"]);
    await expect(storage.getItem("a")).resolves.toBeUndefined();
  });
});
