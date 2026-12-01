// Private to the package: no barrel re-exports this file.
import type { BorrowDepositParams } from "./types";

const CURRENCY_ID_PATTERN = /^[A-Za-z0-9_./()-]{1,200}$/;

export function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function pickCurrencyId(value: unknown): string | undefined {
  return typeof value === "string" && CURRENCY_ID_PATTERN.test(value) ? value : undefined;
}

export function pickBorrowDepositParams(raw: unknown): BorrowDepositParams | undefined {
  if (!isRecord(raw) || raw.intent !== "deposit") return undefined;
  const collateralCurrencyId = pickCurrencyId(raw.collateralCurrencyId);
  const loanCurrencyId = pickCurrencyId(raw.loanCurrencyId);
  return {
    intent: "deposit",
    ...(collateralCurrencyId && { collateralCurrencyId }),
    ...(loanCurrencyId && { loanCurrencyId }),
  };
}
