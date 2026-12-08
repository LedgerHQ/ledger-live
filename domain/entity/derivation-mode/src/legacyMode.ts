import { z } from "zod";
import { DERIVATION_MODES } from "./modes.internals";

/** A mode of `ledger-wallet-framework/derivation.ts`, the legacy key of its table; "" is the BIP44 default. Never shown by a UI: see `DerivationTag`. */
export type LegacyDerivationMode = keyof typeof DERIVATION_MODES;

const isLegacyDerivationMode = (value: unknown): value is LegacyDerivationMode =>
  typeof value === "string" && Object.hasOwn(DERIVATION_MODES, value);

export const LegacyDerivationModeSchema = z.custom<LegacyDerivationMode>(isLegacyDerivationMode, {
  message: "Unknown derivation mode",
});
