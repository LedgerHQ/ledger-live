// Private to the package: no barrel re-exports this file.
import {
  CryptoOrTokenCurrencyIdSchema,
  type CryptoOrTokenCurrencyId,
} from "@domain/entity-currency";
import type { BorrowDepositParams } from "./types";

const UNTRUSTED_CURRENCY_ID_PATTERN = /^[A-Za-z0-9_./():-]{1,200}$/;

export function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function parseCurrencyId(value: unknown): CryptoOrTokenCurrencyId | undefined {
  const parsed = CryptoOrTokenCurrencyIdSchema.safeParse(value);
  return parsed.success ? parsed.data : undefined;
}

function pickUntrustedCurrencyId(value: unknown): CryptoOrTokenCurrencyId | undefined {
  const hasSafeShape = typeof value === "string" && UNTRUSTED_CURRENCY_ID_PATTERN.test(value);
  return hasSafeShape ? parseCurrencyId(value) : undefined;
}

export function pickBorrowDepositParams(raw: unknown): BorrowDepositParams | undefined {
  if (!isRecord(raw) || raw.intent !== "deposit") return undefined;
  const collateralCurrencyId = pickUntrustedCurrencyId(raw.collateralCurrencyId);
  const loanCurrencyId = pickUntrustedCurrencyId(raw.loanCurrencyId);
  return {
    intent: "deposit",
    ...(collateralCurrencyId && { collateralCurrencyId }),
    ...(loanCurrencyId && { loanCurrencyId }),
  };
}
