import { z } from "zod";

/** The part of the CVS `GET /v3/currencies` payload the About section reads; the rest is ignored. */
export const CurrencyDetailsWireSchema = z.object({
  description: z.string().nullish(),
  links: z
    .object({
      website: z.array(z.string().nullable()).nullish(),
      whitepaper: z.string().nullish(),
      twitter: z.string().nullish(),
    })
    .nullish(),
});

export type CurrencyDetailsWire = z.infer<typeof CurrencyDetailsWireSchema>;
