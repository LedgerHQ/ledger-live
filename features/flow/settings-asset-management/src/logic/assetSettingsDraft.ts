import type { CryptoAsset } from "../types";

export type AssetSettingsDraft = Readonly<{ confirmations: string; unitId: string }>;

export type AssetSettingsChanges = Readonly<{ confirmations?: number; unitId?: string }>;

export const draftOf = (asset: CryptoAsset): AssetSettingsDraft => ({
  confirmations: asset.confirmations ? String(asset.confirmations.value) : "",
  unitId: asset.unitId,
});

export function parseConfirmations(
  text: string,
  { min, max }: Readonly<{ min: number; max: number }>,
): number | undefined {
  const trimmed = text.trim();
  if (!/^\d+$/.test(trimmed)) return undefined;
  const value = Number(trimmed);
  return value >= min && value <= max ? value : undefined;
}

export function isDraftValid(asset: CryptoAsset, draft: AssetSettingsDraft): boolean {
  if (!asset.confirmations) return true;
  return parseConfirmations(draft.confirmations, asset.confirmations) !== undefined;
}

export function changesOf(asset: CryptoAsset, draft: AssetSettingsDraft): AssetSettingsChanges {
  const changes: { confirmations?: number; unitId?: string } = {};
  if (asset.confirmations) {
    const confirmations = parseConfirmations(draft.confirmations, asset.confirmations);
    if (confirmations !== undefined && confirmations !== asset.confirmations.value) {
      changes.confirmations = confirmations;
    }
  }
  if (draft.unitId !== asset.unitId) changes.unitId = draft.unitId;
  return changes;
}
