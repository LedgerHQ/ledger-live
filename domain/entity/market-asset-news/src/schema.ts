import { z } from "zod";
import { DateTimeIsoSchema, HttpsUrlSchema, NonEmptyStringSchema } from "@shared/schema-primitives";

export const MarketAssetNewsItemSchema = z.object({
  title: NonEmptyStringSchema,
  url: HttpsUrlSchema,
  source: NonEmptyStringSchema,
  publishedAt: DateTimeIsoSchema,
  imageUrl: HttpsUrlSchema.optional().catch(undefined),
});

export const MarketAssetNewsSchema = z.array(MarketAssetNewsItemSchema);
