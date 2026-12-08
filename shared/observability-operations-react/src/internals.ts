import {
  annotateOperation,
  failOperation,
  isOperationActive,
  startOperation,
  succeedOperation,
} from "@shared/observability-operations";
import type { OperationHookTracker } from "./useOperation";

export const defaultOperationTracker: OperationHookTracker = {
  start: startOperation,
  annotate: annotateOperation,
  succeed: succeedOperation,
  fail: failOperation,
  isActive: isOperationActive,
};
