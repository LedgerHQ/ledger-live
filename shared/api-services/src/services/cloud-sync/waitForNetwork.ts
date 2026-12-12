import type { BaseQueryApi } from "@reduxjs/toolkit/query";
import { CLOUD_SYNC_ONLINE_POLL_MS } from "./constants";
import { selectIsCloudSyncOnline, type CloudSyncOnlineState } from "./online";

/** Resolves true once the network is up, false if the request is aborted while it waits. */
export function whenCloudSyncOnline(
  api: Pick<BaseQueryApi, "getState" | "signal">,
): Promise<boolean> {
  return new Promise(resolve => {
    const poll = setInterval(settleIfDone, CLOUD_SYNC_ONLINE_POLL_MS);
    api.signal.addEventListener("abort", settleIfDone, { once: true });
    settleIfDone();

    function settleIfDone() {
      const isOnline = selectIsCloudSyncOnline(api.getState() as CloudSyncOnlineState);
      if (!isOnline && !api.signal.aborted) return;
      clearInterval(poll);
      api.signal.removeEventListener("abort", settleIfDone);
      resolve(isOnline);
    }
  });
}
