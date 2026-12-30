import { EventEmitter } from "node:events";

/** Turns a transport error or closure into an `error` event, which rejects the pending wait if there is one. */
export function createConnectionEvents() {
  const events = new EventEmitter();
  const failPendingWait = (error: Error) => {
    const isWaiting = events.listenerCount("error") > 0;
    if (isWaiting) events.emit("error", error);
  };
  return {
    events,
    onError: failPendingWait,
    onClose: () => failPendingWait(new Error("The connection to the relay closed.")),
  };
}
