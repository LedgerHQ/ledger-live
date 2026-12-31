import type { ApiServiceDescriptor } from "../../compose";
import { cloudSyncApi, type CloudSyncApi } from "./api";

// Cloud Sync has no `extraArgument` contract yet: its endpoints receive their url.
export function cloudSyncService(): ApiServiceDescriptor<CloudSyncApi> {
  return { api: cloudSyncApi, buildExtra: () => ({}) };
}
