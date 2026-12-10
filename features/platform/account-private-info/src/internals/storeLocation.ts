import { NativeModules, Platform } from "react-native";
import { deleteMMKV, existsMMKV } from "react-native-mmkv";

/** Implemented by the iOS app: a directory under Application Support, excluded from backups. */
type BackupExcludedDirectoryModule = {
  prepare(name: string): Promise<string>;
  clear(name: string): Promise<string>;
};

const DIRECTORY_NAME = "account-private-info";

function backupExcludedDirectory(): BackupExcludedDirectoryModule {
  const module: BackupExcludedDirectoryModule | undefined =
    NativeModules.BackupExcludedDirectoryModule;
  if (!module) throw new Error("BackupExcludedDirectoryModule is not linked");
  return module;
}

/**
 * Where MMKV keeps the store file, emptied first when its key is gone. On iOS it is a directory
 * excluded from backups, and a copy at the default location, which is backed up, is deleted. Android
 * keeps the default location: the app's data extraction rules exclude it from backups and transfers.
 */
export async function storeLocation(
  id: string,
  { emptied }: { emptied: boolean },
): Promise<{ path?: string }> {
  if (Platform.OS !== "ios") {
    if (emptied && existsMMKV(id)) deleteMMKV(id);
    return {};
  }
  if (existsMMKV(id)) deleteMMKV(id);
  const directory = backupExcludedDirectory();
  const path = emptied
    ? await directory.clear(DIRECTORY_NAME)
    : await directory.prepare(DIRECTORY_NAME);
  return { path };
}
