import { z } from "zod";
import { HttpsUrlSchema, NonEmptyStringSchema } from "@shared/schema-primitives";

export const MarketAssetAboutSchema = z.object({
  description: NonEmptyStringSchema.optional(),
  website: HttpsUrlSchema.optional(),
  twitter: HttpsUrlSchema.optional(),
  whitepaper: HttpsUrlSchema.optional(),
});
