import { power } from "~/renderer/bridge";

/** Keeps the screen awake until the returned release function is called. */
export function keepScreenAwake(): () => void {
  const blockerId = power.keepScreenAwake().catch(error => {
    console.warn("keepScreenAwake: failed to activate keep awake", error);
    return undefined;
  });

  return () => {
    blockerId
      .then(id => (id === undefined ? undefined : power.release(id)))
      .catch(error => {
        console.warn("keepScreenAwake: failed to release keep awake", error);
      });
  };
}
