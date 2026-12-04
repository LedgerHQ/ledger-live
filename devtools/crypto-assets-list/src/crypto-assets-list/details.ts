import type { CryptoAssetToken } from "../types";
import { detailLabels } from "./copy";

export interface TokenDetail {
  readonly label: string;
  readonly value: string;
}

export const toLabel = (field: string): string =>
  field.replaceAll("_", " ").replace(/\b\w/g, char => char.toUpperCase());

/** The details a token has, in reading order: a missing field has no row. */
export function toDetails(token: CryptoAssetToken): readonly TokenDetail[] {
  const details: TokenDetail[] = [{ label: detailLabels.id, value: token.id }];
  if (token.contractAddress) {
    details.push({ label: detailLabels.contractAddress, value: token.contractAddress });
  }
  if (token.tokenType) details.push({ label: detailLabels.tokenType, value: token.tokenType });
  if (token.parentCurrency) {
    details.push({ label: detailLabels.parentCurrency, value: token.parentCurrency });
  }
  if (token.ledgerSignature) {
    details.push({ label: detailLabels.ledgerSignature, value: token.ledgerSignature });
  }
  if (token.units && token.units.length > 0) {
    details.push({
      label: detailLabels.units,
      value: token.units
        .map(unit => `${unit.name} (${unit.code}): magnitude ${unit.magnitude}`)
        .join("\n"),
    });
  }
  details.push({ label: detailLabels.delisted, value: token.delisted ? "Yes" : "No" });
  return details;
}
