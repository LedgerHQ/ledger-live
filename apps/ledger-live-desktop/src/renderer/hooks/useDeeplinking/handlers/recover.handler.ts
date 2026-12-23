import type { RecoverState } from "~/renderer/screens/recover/Player";
import { DeeplinkHandler } from "../types";

function recoverState(value: unknown): RecoverState {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? { ...value } : {};
}

export const recoverHandler: DeeplinkHandler<"recover"> = (route, context) => {
  const { path, search } = route;
  const { navigate, recoverAppId, currentPathname, currentSearch, currentLocationState } = context;
  // When no path (e.g. ledgerwallet://recover), use default Ledger Recover app id from feature flag
  const appId = path || recoverAppId || "";
  const targetPath = `/recover/${appId}`;
  if (targetPath !== currentPathname) return navigate(targetPath, undefined, search);
  const previous = recoverState(currentLocationState);
  if (search !== currentSearch) {
    if (previous.deviceOnboardingLocation || (previous.restoreDeviceModelId && previous.deviceId)) {
      return navigate(targetPath, previous, search, { replace: true });
    }
    return navigate(targetPath, undefined, search);
  }
  navigate(targetPath, { ...previous, recoverDeeplinkAt: String(Date.now()) }, search);
};

export const recoverRestoreFlowHandler: DeeplinkHandler<"recover-restore-flow"> = (
  _route,
  { navigate, currentPathname, currentLocationState },
) => {
  const { deviceId, restoreDeviceModelId } = recoverState(currentLocationState);
  if (currentPathname === "/recover-restore" && deviceId) return;
  if (currentPathname.startsWith("/recover/") && restoreDeviceModelId && deviceId) {
    return navigate("/recover-restore", { deviceId }, undefined, { replace: true });
  }
  navigate("/recover-restore");
};
