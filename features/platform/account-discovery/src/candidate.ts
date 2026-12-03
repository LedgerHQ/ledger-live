import { z } from "zod";
import { NetworkIdSchema } from "@domain/entity-network";
import { DERIVATION_MODES } from "./internals/derivation/modes.internals";
import { AccountPathSchema, AddressPathSchema } from "@domain/entity-derivation-path";

/** A mode of `ledger-wallet-framework/derivation.ts`, the vocabulary of `@ledgerhq/types-live`; "" is the BIP44 default. */
export type LegacyDerivationMode = keyof typeof DERIVATION_MODES;

const isLegacyDerivationMode = (value: unknown): value is LegacyDerivationMode =>
  typeof value === "string" && Object.hasOwn(DERIVATION_MODES, value);

export const LegacyDerivationModeSchema = z.custom<LegacyDerivationMode>(isLegacyDerivationMode, {
  message: "Unknown derivation mode",
});

/** Where to derive one account a scan may find; the device's answer makes it an `AccountDescriptor`. */
export const AccountCandidateSchema = z.object({
  network: NetworkIdSchema,
  legacyDerivationMode: LegacyDerivationModeSchema,
  index: z.number().int().nonnegative(),
  accountPath: AccountPathSchema,
  addressPath: AddressPathSchema,
});

export type AccountCandidate = Readonly<z.infer<typeof AccountCandidateSchema>>;
