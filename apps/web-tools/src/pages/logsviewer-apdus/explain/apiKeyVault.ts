export const API_KEY_STORAGE_KEY = "web-tools.logsviewer.anthropic-api-key";
export const DEFAULT_KEY_TTL_MS = 7_200_000;

const MASK_VISIBLE_CHARS = 9;
const MASK_SUFFIX = "…";
const ADMIN_KEY_PREFIX = "sk-ant-admin";
const KEY_SHAPE = /^sk-ant-[A-Za-z0-9_-]{32,250}$/;

export type KeyStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export type VaultTimers = Readonly<{
  setTimeout: (callback: () => void, delayMs: number) => unknown;
  clearTimeout: (handle: unknown) => void;
}>;

export type ApiKeySnapshot = Readonly<{
  hasKey: boolean;
  masked: string | null;
  remembered: boolean;
  expiresAt: number | null;
}>;

export type ApiKeyRejection = "admin-key" | "invalid-format";

export type SetKeyResult =
  | Readonly<{ ok: true }>
  | Readonly<{ ok: false; reason: ApiKeyRejection }>;

export type ApiKeyVault = Readonly<{
  restore: () => void;
  set: (raw: string, remember: boolean) => SetKeyResult;
  peekForSend: () => string | null;
  snapshot: () => ApiKeySnapshot;
  subscribe: (listener: () => void) => () => void;
  clear: () => void;
  dropMemory: () => void;
}>;

export type ApiKeyVaultOptions = Readonly<{
  storage: KeyStorage | null;
  now?: () => number;
  ttlMs?: number;
  timers?: VaultTimers;
}>;

type StoredKey = Readonly<{ key: string; expiresAt: number }>;

const DEFAULT_TIMERS: VaultTimers = {
  setTimeout: (callback, delayMs) => globalThis.setTimeout(callback, delayMs),
  clearTimeout: handle => globalThis.clearTimeout(handle as ReturnType<typeof setTimeout>),
};

const expiryTimerOwners = new WeakMap<object, () => void>();

const EMPTY_SNAPSHOT: ApiKeySnapshot = Object.freeze({
  hasKey: false,
  masked: null,
  remembered: false,
  expiresAt: null,
});

export function validateApiKey(raw: string): SetKeyResult {
  const key = raw.trim();
  if (key.startsWith(ADMIN_KEY_PREFIX)) return { ok: false, reason: "admin-key" };
  return KEY_SHAPE.test(key) ? { ok: true } : { ok: false, reason: "invalid-format" };
}

export const maskApiKey = (key: string): string =>
  `${key.slice(0, MASK_VISIBLE_CHARS)}${MASK_SUFFIX}`;

function parseStoredKey(serialised: string | null): StoredKey | null {
  if (serialised === null) return null;
  try {
    const parsed: unknown = JSON.parse(serialised);
    if (typeof parsed !== "object" || parsed === null) return null;
    const { key, expiresAt } = parsed as { key?: unknown; expiresAt?: unknown };
    const valid =
      typeof key === "string" && typeof expiresAt === "number" && Number.isFinite(expiresAt);
    return valid ? { key, expiresAt } : null;
  } catch {
    return null;
  }
}

export function createApiKeyVault({
  storage,
  now = Date.now,
  ttlMs = DEFAULT_KEY_TTL_MS,
  timers = DEFAULT_TIMERS,
}: ApiKeyVaultOptions): ApiKeyVault {
  let key: string | null = null;
  let expiresAt: number | null = null;
  let timer: unknown = null;
  let current = EMPTY_SNAPSHOT;
  const listeners = new Set<() => void>();
  const expirySlot: object = storage ?? {};

  const publish = (): void => {
    current =
      key === null
        ? EMPTY_SNAPSHOT
        : Object.freeze({
            hasKey: true,
            masked: maskApiKey(key),
            remembered: expiresAt !== null,
            expiresAt,
          });
    listeners.forEach(listener => listener());
  };

  const readStored = (): StoredKey | null => {
    try {
      return parseStoredKey(storage ? storage.getItem(API_KEY_STORAGE_KEY) : null);
    } catch {
      return null;
    }
  };

  const removeStored = (): void => {
    try {
      storage?.removeItem(API_KEY_STORAGE_KEY);
    } catch {
      return;
    }
  };

  const writeStored = (value: StoredKey): boolean => {
    try {
      storage?.setItem(API_KEY_STORAGE_KEY, JSON.stringify(value));
      return storage !== null;
    } catch {
      return false;
    }
  };

  const cancelTimer = (): void => {
    if (timer === null) return;
    timers.clearTimeout(timer);
    timer = null;
  };

  const forgetKey = (): void => {
    key = null;
    expiresAt = null;
  };

  const onExpiry = (deadline: number): void => {
    timer = null;
    const remaining = deadline - now();
    if (remaining > 0) {
      schedule(deadline);
      return;
    }
    const stored = readStored();
    if (stored === null || stored.expiresAt <= now()) removeStored();
    if (expiresAt !== null && expiresAt <= now()) forgetKey();
    publish();
  };

  const schedule = (deadline: number): void => {
    cancelTimer();
    expiryTimerOwners.get(expirySlot)?.();
    timer = timers.setTimeout(() => onExpiry(deadline), Math.max(0, deadline - now()));
    expiryTimerOwners.set(expirySlot, cancelTimer);
  };

  const restore = (): void => {
    const stored = readStored();
    const usable = stored !== null && stored.expiresAt > now() && validateApiKey(stored.key).ok;
    if (!usable) {
      removeStored();
      return;
    }
    key = stored.key;
    expiresAt = stored.expiresAt;
    schedule(stored.expiresAt);
    publish();
  };

  return {
    restore,
    set: (raw, remember) => {
      const validation = validateApiKey(raw);
      if (!validation.ok) return validation;
      key = raw.trim();
      const deadline = now() + ttlMs;
      const stored = remember && writeStored({ key, expiresAt: deadline });
      if (stored) {
        expiresAt = deadline;
        schedule(deadline);
      } else {
        expiresAt = null;
        cancelTimer();
        removeStored();
      }
      publish();
      return validation;
    },
    peekForSend: () => {
      if (expiresAt !== null && expiresAt <= now()) {
        forgetKey();
        cancelTimer();
        removeStored();
        publish();
      }
      return key;
    },
    snapshot: () => current,
    subscribe: listener => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    clear: () => {
      forgetKey();
      cancelTimer();
      removeStored();
      publish();
    },
    dropMemory: () => {
      forgetKey();
      publish();
    },
  };
}
