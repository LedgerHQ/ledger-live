import type { z } from "zod";
import type { PendingEnergyRentSchema } from "./schema";

export type PendingEnergyRent = z.infer<typeof PendingEnergyRentSchema>;
