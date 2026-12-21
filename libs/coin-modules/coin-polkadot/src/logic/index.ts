/**
 * This directory is about pure coin logic.
 * Its goal is to be as much as possible versatile code,
 * and therefore can be used with "any Ledger product"
 */

export {
  craftTransaction,
  craftEstimationTransaction,
  defaultExtrinsicArg,
  rawEncode,
  type CreateExtrinsicArg,
} from "./craftTransaction";
export {
  parseCraftedTransaction,
  resolveSignPayload,
  serializeCraftedTransaction,
  signExtrinsic,
} from "./signTransaction";

export { broadcast } from "./broadcast";
export { getBalance } from "./getBalance";
export { estimateFees } from "./estimateFees";
export { getBlock } from "./getBlock";
export { getBlockInfo } from "./getBlockInfo";
export { lastBlock } from "./lastBlock";
export { listOperations } from "./listOperations";
export {
  isPolkadotTxData,
  maxStakingAmount,
  resolvePolkadotMode,
  validateIntent,
  type PolkadotIntent,
} from "./validateIntent";
export { combine } from "./combine";
export {
  craftIntent,
  craftIntentData,
  estimateIntent,
  validateIntentWithFees,
} from "./craftIntent";
export { getNextSequence } from "./getNextSequence";
export { listOperationsPage } from "./listOperationsPage";
