import { z } from "zod";
import { AccountPathSchema, AddressPathSchema } from "@domain/entity-derivation-path";
import {
  LegacyDerivationModeSchema,
  type LegacyDerivationMode,
} from "@domain/entity-derivation-mode";
import { NetworkIdSchema } from "@domain/entity-network";

export type DerivationMode = LegacyDerivationMode;

export const DerivationModeSchema = LegacyDerivationModeSchema;

/** Where to derive one account a scan may find; the device's answer makes it an `AccountDescriptor`. */
export const AccountCandidateSchema = z.object({
  network: NetworkIdSchema,
  derivationMode: DerivationModeSchema,
  index: z.number().int().nonnegative(),
  accountPath: AccountPathSchema,
  addressPath: AddressPathSchema,
});

export type AccountCandidate = Readonly<z.infer<typeof AccountCandidateSchema>>;
