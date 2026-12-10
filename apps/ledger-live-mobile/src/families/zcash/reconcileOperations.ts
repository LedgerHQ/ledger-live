import { reconcileOperations } from "@ledgerhq/coin-zcash/logic/reconcileOperations";
import type { ReconcileOperations } from "LLM/utils/familyAccountSlots";

const zcashReconcileOperations: ReconcileOperations = operations => reconcileOperations(operations);

export default zcashReconcileOperations;
