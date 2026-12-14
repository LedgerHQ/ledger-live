import { useEffect, useRef } from "react";
import type { OperationAttributes, OperationFailureReason } from "@shared/observability-operations";
import { defaultOperationTracker } from "./internals";
import {
  createUseOperation,
  type OperationHandle,
  type OperationHookTracker,
} from "./useOperation";

export type TerminalOperationStatus =
  | Readonly<{ type: "succeeded"; attributes?: OperationAttributes }>
  | Readonly<{ type: "failed"; reason: OperationFailureReason; attributes?: OperationAttributes }>;

export type OperationStatus = Readonly<{ type: "running" }> | TerminalOperationStatus;

export type UseOperationStatusOptions = {
  attributes?: OperationAttributes;
  operationKey?: string;
};

type Tracking = {
  identity: string;
  phase: "idle" | OperationStatus["type"];
  attempt: number;
  attributesKey: string;
};

const notStarted = (identity: string): Tracking => ({
  identity,
  phase: "idle",
  attempt: 0,
  attributesKey: "",
});

export function endOperation(handle: OperationHandle, status: TerminalOperationStatus): void {
  if (status.type === "succeeded") handle.succeed(status.attributes);
  else handle.fail(status.reason, status.attributes);
}

export function createUseOperationStatus(tracker: OperationHookTracker) {
  const useOperation = createUseOperation(tracker);

  return function useOperationStatus(
    name: string,
    status: OperationStatus,
    { attributes, operationKey }: UseOperationStatusOptions = {},
  ): void {
    const operation = useOperation(name, { operationKey });
    const identity = JSON.stringify([name, operationKey]);
    const tracking = useRef(notStarted(identity));

    useEffect(() => {
      if (tracking.current.identity !== identity) tracking.current = notStarted(identity);
      const current = tracking.current;
      const attributesKey = JSON.stringify(attributes ?? {});
      if (current.phase === "failed" && status.type === "running") current.phase = "idle";
      if (current.phase === "idle") {
        const attempt = current.attempt + 1;
        if (operation.start({ ...attributes, attempt })) {
          current.phase = "running";
          current.attempt = attempt;
        }
      } else if (current.phase === "running" && current.attributesKey !== attributesKey) {
        operation.annotate(attributes ?? {});
      }
      current.attributesKey = attributesKey;
      if (current.phase === "running" && status.type !== "running") {
        current.phase = status.type;
        endOperation(operation, { ...status, attributes: { ...attributes, ...status.attributes } });
      }
    });

    useEffect(
      () => () => {
        const current = tracking.current;
        if (current.phase !== "running") return;
        current.phase = "idle";
        current.attempt -= 1;
      },
      [],
    );
  };
}

export const useOperationStatus = createUseOperationStatus(defaultOperationTracker);
