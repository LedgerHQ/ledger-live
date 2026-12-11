import type { z } from "zod";
import type { MarketAssetAboutSchema } from "./schema";

export type MarketAssetAbout = z.infer<typeof MarketAssetAboutSchema>;
