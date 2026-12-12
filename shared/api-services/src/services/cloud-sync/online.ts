import { CLOUD_SYNC_REDUCER_PATH } from "./constants";

/** The part of the app state this reads: the Cloud Sync api, when the app registers it. */
export type CloudSyncOnlineState = Readonly<{
  [reducerPath in typeof CLOUD_SYNC_REDUCER_PATH]?: Readonly<{
    config: Readonly<{ online: boolean }>;
  }>;
}>;

/** Whether the network is up, as the app's `setupListeners` reports it to the Cloud Sync api. */
export function selectIsCloudSyncOnline(state: CloudSyncOnlineState): boolean {
  return state[CLOUD_SYNC_REDUCER_PATH]?.config.online ?? true;
}
