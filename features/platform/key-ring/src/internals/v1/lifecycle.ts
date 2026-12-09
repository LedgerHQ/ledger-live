import type { TrustchainLifecycle } from "@ledgerhq/ledger-key-ring-protocol/types";
import type { KeyRingStream } from "../../types";
import type { LifecycleHub } from "../lifecycleHub";
import { streamRefOf, v1Stream } from "./stream";

/** The v1 SDK takes one lifecycle at construction: this one forwards to whatever is registered. */
export function v1Lifecycle(lifecycleHub: LifecycleHub): TrustchainLifecycle {
  return {
    async onTrustchainRotation(sdk, oldTrustchain, memberCredentials) {
      // Sequential on purpose: handlers run in registration order.
      const afterRotation = await lifecycleHub
        .rotationHandlers()
        .reduce<Promise<Array<(next: KeyRingStream) => Promise<void>>>>(
          async (previous, handler) => {
            const collected = await previous;
            collected.push(
              await handler(
                v1Stream(sdk, oldTrustchain, streamRefOf(oldTrustchain), memberCredentials),
              ),
            );
            return collected;
          },
          Promise.resolve([]),
        );
      return async newTrustchain => {
        const newRef = streamRefOf(newTrustchain);
        await afterRotation.reduce(
          (previous, after) =>
            previous.then(() => after(v1Stream(sdk, newTrustchain, newRef, memberCredentials))),
          Promise.resolve(),
        );
        lifecycleHub.emit({ type: "key-rotated", tree: newRef });
      };
    },
  };
}
