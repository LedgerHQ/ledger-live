import {
  API_KEY_STORAGE_KEY,
  DEFAULT_KEY_TTL_MS,
  createApiKeyVault,
  maskApiKey,
  validateApiKey,
  type KeyStorage,
  type VaultTimers,
} from "./apiKeyVault";

const KEY = `sk-ant-api03-${"A1b2_C3d4-".repeat(5)}`;
const OTHER_KEY = `sk-ant-api03-${"Z9y8_X7w6-".repeat(5)}`;
const START = 1_000_000;
const CONSOLE_METHODS = ["log", "info", "warn", "error", "debug"] as const;

function memoryStorage(initial: Record<string, string> = {}) {
  const items = new Map(Object.entries(initial));
  const storage = {
    getItem: jest.fn((key: string) => items.get(key) ?? null),
    setItem: jest.fn((key: string, value: string) => {
      items.set(key, value);
    }),
    removeItem: jest.fn((key: string) => {
      items.delete(key);
    }),
  };
  return { storage: storage as KeyStorage & typeof storage, items };
}

function manualTimers() {
  const pending = new Map<number, () => void>();
  let nextHandle = 1;
  const timers: VaultTimers = {
    setTimeout: jest.fn((callback: () => void) => {
      const handle = nextHandle++;
      pending.set(handle, callback);
      return handle;
    }),
    clearTimeout: jest.fn((handle: unknown) => {
      pending.delete(handle as number);
    }),
  };
  const fire = () => {
    const callbacks = [...pending.values()];
    pending.clear();
    callbacks.forEach(callback => callback());
  };
  return { timers, pending, fire };
}

function setup(initial: Record<string, string> = {}) {
  let now = START;
  const { storage, items } = memoryStorage(initial);
  const { timers, pending, fire } = manualTimers();
  const vault = createApiKeyVault({ storage, now: () => now, timers });
  vault.restore();
  return {
    vault,
    storage,
    items,
    timers,
    pending,
    fire,
    advance: (ms: number) => {
      now += ms;
    },
  };
}

const stored = (key: string, expiresAt: number) => ({
  [API_KEY_STORAGE_KEY]: JSON.stringify({ key, expiresAt }),
});

describe("validateApiKey and maskApiKey", () => {
  it("should accept a regular key after trimming", () => {
    expect(validateApiKey(`  ${KEY}\n`)).toEqual({ ok: true });
  });

  it("should refuse admin keys", () => {
    expect(validateApiKey(`sk-ant-admin01-${"a".repeat(40)}`)).toEqual({
      ok: false,
      reason: "admin-key",
    });
  });

  it.each([
    ["a short key", "sk-ant-abc"],
    ["a long key", `sk-ant-${"a".repeat(251)}`],
    ["a key with spaces", `sk-ant-${"a".repeat(20)} ${"b".repeat(20)}`],
    ["another prefix", `sk-${"a".repeat(40)}`],
  ])("should refuse %s", (_, key) => {
    expect(validateApiKey(key)).toEqual({ ok: false, reason: "invalid-format" });
  });

  it("should show only the first nine characters", () => {
    expect(maskApiKey(KEY)).toBe("sk-ant-ap…");
  });
});

describe("createApiKeyVault", () => {
  const spies: jest.SpyInstance[] = [];

  beforeEach(() => {
    CONSOLE_METHODS.forEach(method => spies.push(jest.spyOn(console, method)));
  });

  afterEach(() => {
    spies.forEach(spy => expect(spy).not.toHaveBeenCalled());
    spies.splice(0).forEach(spy => spy.mockRestore());
  });

  it("should start empty", () => {
    const { vault } = setup();
    expect(vault.snapshot()).toEqual({
      hasKey: false,
      masked: null,
      remembered: false,
      expiresAt: null,
    });
    expect(vault.peekForSend()).toBeNull();
  });

  it("should keep a key in memory by default and never expose it in the snapshot", () => {
    const { vault, storage } = setup();
    expect(vault.set(KEY, false)).toEqual({ ok: true });
    expect(vault.snapshot()).toEqual({
      hasKey: true,
      masked: "sk-ant-ap…",
      remembered: false,
      expiresAt: null,
    });
    expect(JSON.stringify(vault.snapshot())).not.toContain(KEY.slice(9));
    expect(vault.peekForSend()).toBe(KEY);
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it("should return the same snapshot object until something changes", () => {
    const { vault } = setup();
    const before = vault.snapshot();
    expect(vault.snapshot()).toBe(before);
    vault.set(KEY, false);
    expect(vault.snapshot()).not.toBe(before);
    expect(Object.isFrozen(vault.snapshot())).toBe(true);
  });

  it("should refuse an invalid key and keep the current one", () => {
    const { vault } = setup();
    vault.set(KEY, false);
    expect(vault.set(`sk-ant-admin01-${"a".repeat(40)}`, false)).toEqual({
      ok: false,
      reason: "admin-key",
    });
    expect(vault.peekForSend()).toBe(KEY);
  });

  it("should notify subscribers until they unsubscribe", () => {
    const { vault } = setup();
    const listener = jest.fn();
    const unsubscribe = vault.subscribe(listener);
    vault.set(KEY, false);
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
    vault.clear();
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("should store the key with its expiry only when asked to remember it", () => {
    const { vault, items } = setup();
    vault.set(KEY, true);
    const expiresAt = START + DEFAULT_KEY_TTL_MS;
    expect(JSON.parse(items.get(API_KEY_STORAGE_KEY) as string)).toEqual({ key: KEY, expiresAt });
    expect(vault.snapshot()).toEqual({
      hasKey: true,
      masked: "sk-ant-ap…",
      remembered: true,
      expiresAt,
    });
  });

  it("should forget a remembered copy when the key is set again for memory only", () => {
    const { vault, items, pending } = setup();
    vault.set(KEY, true);
    vault.set(OTHER_KEY, false);
    expect(items.has(API_KEY_STORAGE_KEY)).toBe(false);
    expect(pending.size).toBe(0);
    expect(vault.peekForSend()).toBe(OTHER_KEY);
  });

  it("should fall back to memory when storage is missing or refuses the write", () => {
    const withoutStorage = createApiKeyVault({ storage: null, now: () => START });
    withoutStorage.set(KEY, true);
    expect(withoutStorage.snapshot().remembered).toBe(false);
    const { vault, storage } = setup();
    storage.setItem.mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });
    storage.removeItem.mockImplementation(() => {
      throw new Error("SecurityError");
    });
    vault.set(KEY, true);
    expect(vault.snapshot()).toMatchObject({ hasKey: true, remembered: false });
  });

  it("should remove the stored copy and the key when the timer reaches the expiry", () => {
    const { vault, items, timers, fire, advance } = setup();
    const listener = jest.fn();
    vault.subscribe(listener);
    vault.set(KEY, true);
    expect(timers.setTimeout).toHaveBeenLastCalledWith(expect.any(Function), DEFAULT_KEY_TTL_MS);
    advance(DEFAULT_KEY_TTL_MS);
    fire();
    expect(items.has(API_KEY_STORAGE_KEY)).toBe(false);
    expect(vault.snapshot().hasKey).toBe(false);
    expect(vault.peekForSend()).toBeNull();
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it("should wait again when the timer fires before the expiry", () => {
    const { vault, timers, pending, fire, advance } = setup();
    vault.set(KEY, true);
    advance(DEFAULT_KEY_TTL_MS - 10);
    fire();
    expect(vault.peekForSend()).toBe(KEY);
    expect(pending.size).toBe(1);
    expect(timers.setTimeout).toHaveBeenLastCalledWith(expect.any(Function), 10);
  });

  it("should re-check the expiry when the key is read for sending", () => {
    const { vault, items, pending, advance } = setup();
    vault.set(KEY, true);
    advance(DEFAULT_KEY_TTL_MS);
    expect(vault.peekForSend()).toBeNull();
    expect(items.has(API_KEY_STORAGE_KEY)).toBe(false);
    expect(pending.size).toBe(0);
    expect(vault.snapshot().hasKey).toBe(false);
  });

  it("should restore an unexpired valid key from storage and schedule its removal", () => {
    const expiresAt = START + 1000;
    const { vault, timers } = setup(stored(KEY, expiresAt));
    expect(vault.snapshot()).toEqual({
      hasKey: true,
      masked: "sk-ant-ap…",
      remembered: true,
      expiresAt,
    });
    expect(vault.peekForSend()).toBe(KEY);
    expect(timers.setTimeout).toHaveBeenCalledWith(expect.any(Function), 1000);
  });

  it.each([
    ["an expired key", stored(KEY, START)],
    ["an invalid key", stored("sk-ant-short", START + 1000)],
    ["an admin key", stored(`sk-ant-admin01-${"a".repeat(40)}`, START + 1000)],
    ["broken JSON", { [API_KEY_STORAGE_KEY]: "{" }],
    ["a JSON string", { [API_KEY_STORAGE_KEY]: '"text"' }],
    ["JSON null", { [API_KEY_STORAGE_KEY]: "null" }],
    [
      "a non-finite expiry",
      { [API_KEY_STORAGE_KEY]: JSON.stringify({ key: KEY, expiresAt: "soon" }) },
    ],
  ])("should remove %s found in storage", (_, initial) => {
    const { vault, items, storage } = setup(initial);
    expect(vault.snapshot().hasKey).toBe(false);
    expect(items.has(API_KEY_STORAGE_KEY)).toBe(false);
    expect(storage.removeItem).toHaveBeenCalledWith(API_KEY_STORAGE_KEY);
  });

  it("should treat unreadable storage as empty", () => {
    const { storage } = memoryStorage();
    storage.getItem.mockImplementation(() => {
      throw new Error("SecurityError");
    });
    const vault = createApiKeyVault({ storage, now: () => START });
    vault.restore();
    expect(vault.snapshot().hasKey).toBe(false);
  });

  it("should read storage only when asked to restore", () => {
    const { storage } = memoryStorage(stored(KEY, START + 1000));
    const vault = createApiKeyVault({ storage, now: () => START, timers: manualTimers().timers });
    expect(storage.getItem).not.toHaveBeenCalled();
    expect(vault.snapshot().hasKey).toBe(false);
    vault.restore();
    expect(vault.snapshot().hasKey).toBe(true);
  });

  it("should keep one expiry timer when it restores the same key twice", () => {
    const { vault, pending } = setup(stored(KEY, START + 1000));
    vault.dropMemory();
    vault.restore();
    expect(pending.size).toBe(1);
    expect(vault.peekForSend()).toBe(KEY);
  });

  it("should cancel the expiry timer of a dropped vault when a new vault restores the same storage", () => {
    const { storage, items } = memoryStorage();
    const { timers, pending, fire } = manualTimers();
    const first = createApiKeyVault({ storage, now: () => START, timers });
    first.set(KEY, true);
    first.dropMemory();
    expect(pending.size).toBe(1);
    const second = createApiKeyVault({ storage, now: () => START, timers });
    second.restore();
    expect(pending.size).toBe(1);
    expect(timers.clearTimeout).toHaveBeenCalledTimes(1);
    expect(second.peekForSend()).toBe(KEY);
    fire();
    expect(items.has(API_KEY_STORAGE_KEY)).toBe(true);
  });

  it("should wipe memory, storage and the timer on clear", () => {
    const { vault, items, pending } = setup();
    vault.set(KEY, true);
    vault.clear();
    expect(vault.snapshot()).toEqual({
      hasKey: false,
      masked: null,
      remembered: false,
      expiresAt: null,
    });
    expect(items.has(API_KEY_STORAGE_KEY)).toBe(false);
    expect(pending.size).toBe(0);
  });

  it("should drop only the memory copy and still remove the stored copy at expiry", () => {
    const { vault, items, pending, fire, advance } = setup();
    vault.set(KEY, true);
    vault.dropMemory();
    expect(vault.peekForSend()).toBeNull();
    expect(items.has(API_KEY_STORAGE_KEY)).toBe(true);
    expect(pending.size).toBe(1);
    advance(DEFAULT_KEY_TTL_MS);
    fire();
    expect(items.has(API_KEY_STORAGE_KEY)).toBe(false);
  });

  it("should keep a newer stored key that another vault wrote", () => {
    const { vault, items, fire, advance } = setup();
    vault.set(KEY, true);
    vault.dropMemory();
    advance(DEFAULT_KEY_TTL_MS);
    items.set(
      API_KEY_STORAGE_KEY,
      JSON.stringify({ key: OTHER_KEY, expiresAt: START + 3 * DEFAULT_KEY_TTL_MS }),
    );
    fire();
    expect(items.has(API_KEY_STORAGE_KEY)).toBe(true);
  });

  it("should use the real clock and timers by default", () => {
    jest.useFakeTimers();
    try {
      const { storage, items } = memoryStorage();
      const vault = createApiKeyVault({ storage });
      vault.set(KEY, true);
      jest.advanceTimersByTime(DEFAULT_KEY_TTL_MS);
      expect(vault.snapshot().hasKey).toBe(false);
      expect(items.has(API_KEY_STORAGE_KEY)).toBe(false);
      vault.set(KEY, true);
      vault.clear();
      expect(jest.getTimerCount()).toBe(0);
    } finally {
      jest.useRealTimers();
    }
  });
});
