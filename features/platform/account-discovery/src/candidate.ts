import { z } from "zod";
import { AccountPathSchema, AddressPathSchema } from "@domain/entity-derivation-path";
import { LegacyDerivationModeSchema } from "@domain/entity-derivation-mode";
import { NetworkIdSchema } from "@domain/entity-network";

/** Where to derive one account a scan may find; the device's answer makes it an `AccountDescriptor`. */
export const AccountCandidateSchema = z.object({
  network: NetworkIdSchema,
  legacyDerivationMode: LegacyDerivationModeSchema,
  index: z.number().int().nonnegative(),
  accountPath: AccountPathSchema,
  addressPath: AddressPathSchema,
});

export type AccountCandidate = Readonly<z.infer<typeof AccountCandidateSchema>>;
