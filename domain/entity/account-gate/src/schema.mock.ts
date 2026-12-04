import {
  AccountGateResultSchema,
  AssetGateResultSchema,
  type AccountGateResult,
  type AssetGateResult,
} from "./schema";

/** An account ready to transact unless overridden. */
export function mockAccountGate(overrides: Partial<AccountGateResult> = {}): AccountGateResult {
  return AccountGateResultSchema.parse({ gate: null, ...overrides });
}

/** An asset the account holds without a gate unless overridden. */
export function mockAssetGate(overrides: Partial<AssetGateResult> = {}): AssetGateResult {
  return AssetGateResultSchema.parse({ gate: null, ...overrides });
}
