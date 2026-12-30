import { useRecoverRestorePath } from "./useRecoverRestorePath";

/** The restore needs the Recover service: without its restore page, Continue would do nothing. */
export function useRecoverRestoreAvailable(): boolean {
  return useRecoverRestorePath() !== undefined;
}
