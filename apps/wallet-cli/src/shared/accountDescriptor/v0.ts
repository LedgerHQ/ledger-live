import { z } from "zod";

/** The live-common account descriptor wallet-cli uses internally: a legacy account id (js:2:...) and the fields to rebuild the account. */
export const AccountDescriptorV0Schema = z.object({
  id: z.string(),
  currencyId: z.string(),
  freshAddress: z.string(),
  seedIdentifier: z.string(),
  derivationMode: z.string(),
  index: z.number(),
});

export type AccountDescriptorV0 = z.infer<typeof AccountDescriptorV0Schema>;
