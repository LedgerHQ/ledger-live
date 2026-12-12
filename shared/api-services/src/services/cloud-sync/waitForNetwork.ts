import type { BaseQueryApi } from "@reduxjs/toolkit/query";
import { CLOUD_SYNC_ONLINE_POLL_MS } from "./constants";
import { selectIsCloudSyncOnline, type CloudSyncOnlineState } from "./online";

/** Resolves true once the network is up, false if the request is aborted while it waits. */
export async function whenCloudSyncOnline(
  api: Pick<BaseQueryApi, "getState" | "signal">,
): Promise<boolean> {
  // Sequential: polls until the network is back, and stops with the request.
  while (!selectIsCloudSyncOnline(api.getState() as CloudSyncOnlineState)) {
    if (api.signal.aborted) return false;
    await pause(CLOUD_SYNC_ONLINE_POLL_MS, api.signal);
  }
  return true;
}

function pause(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise(resolve => {
    const timeout = setTimeout(done, ms);
    signal.addEventListener("abort", done, { once: true });
    function done() {
      clearTimeout(timeout);
      signal.removeEventListener("abort", done);
      resolve();
    }
  });
}
