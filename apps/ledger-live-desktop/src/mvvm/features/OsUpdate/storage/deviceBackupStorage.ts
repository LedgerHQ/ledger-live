import type { DeviceBackupStorage } from "@features/platform-device-os-update";

type Backup = NonNullable<Awaited<ReturnType<DeviceBackupStorage["getBackup"]>>>;

type StoredBackup = Omit<Backup, "createdAt"> & { createdAt: string };

const STORAGE_KEY_PREFIX = "osUpdates.backup.";

const storageKey = (deviceModelId: string) => `${STORAGE_KEY_PREFIX}${deviceModelId}`;

function isStoredApp(value: unknown): value is StoredBackup["installedApps"][number] {
  if (typeof value !== "object" || value === null) return false;
  const { appName, data } = value as Partial<StoredBackup["installedApps"][number]>;

  return typeof appName === "string" && (data === undefined || typeof data === "string");
}

function isStoredBackup(value: unknown): value is StoredBackup {
  if (typeof value !== "object" || value === null) return false;
  const { languageId, installedApps, clsHexImage, createdAt } = value as Partial<StoredBackup>;

  return (
    (languageId === undefined || typeof languageId === "number") &&
    Array.isArray(installedApps) &&
    installedApps.every(isStoredApp) &&
    (clsHexImage === undefined || typeof clsHexImage === "string") &&
    typeof createdAt === "string" &&
    !Number.isNaN(new Date(createdAt).getTime())
  );
}

function deserialize(raw: string): Backup | undefined {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isStoredBackup(parsed)) return undefined;

    return { ...parsed, createdAt: new Date(parsed.createdAt) };
  } catch {
    return undefined;
  }
}

const toPromise = <T>(run: () => T): Promise<T> => new Promise(resolve => resolve(run()));

/**
 * Persists one backup per device model in the renderer's local storage, so that an interrupted OS
 * update can restore it after the app restarts. Unreadable data is treated as "no backup".
 */
export const deviceBackupStorage: DeviceBackupStorage = {
  getBackup(deviceModelId) {
    return toPromise(() => {
      const raw = window.localStorage.getItem(storageKey(deviceModelId));

      return raw === null ? undefined : deserialize(raw);
    });
  },

  saveBackup(deviceModelId, backup) {
    return toPromise(() => {
      const stored: StoredBackup = { ...backup, createdAt: backup.createdAt.toISOString() };

      window.localStorage.setItem(storageKey(deviceModelId), JSON.stringify(stored));
    });
  },

  removeBackup(deviceModelId) {
    return toPromise(() => window.localStorage.removeItem(storageKey(deviceModelId)));
  },
};
