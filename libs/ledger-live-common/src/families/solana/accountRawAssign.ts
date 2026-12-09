import {
  assignFromAccountRaw,
  assignFromTokenAccountRaw,
  assignToAccountRaw,
  assignToTokenAccountRaw,
  fromOperationExtraRaw,
  toOperationExtraRaw,
} from "./serialization";

/**
 * Solana-specific hooks that persist `stakingResources` (and revive accounts still holding the
 * `fromAccountRaw` / `toAccountRaw` cycle — the generic coin framework pipeline is
 * family-agnostic and serializes neither.
 */
export default {
  assignFromAccountRaw,
  assignToAccountRaw,
  assignFromTokenAccountRaw,
  assignToTokenAccountRaw,
  fromOperationExtraRaw,
  toOperationExtraRaw,
};
