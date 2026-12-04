import { useQueuedBottomSheetAdapters } from "../internals/adaptersContext";

/** Whether the app locks its bottom sheets, as during a device action. */
export function useAreBottomSheetsLocked(): boolean {
  return useQueuedBottomSheetAdapters().useAreBottomSheetsLocked();
}
