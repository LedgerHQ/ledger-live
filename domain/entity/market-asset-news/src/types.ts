import type { z } from "zod";
import type { MarketAssetNewsItemSchema } from "./schema";

export type MarketAssetNewsItem = z.infer<typeof MarketAssetNewsItemSchema>;
