import type { LooseBrand } from "@shared/schema-primitives";

/** An `AccountKey` before it is parsed: a plain string fits, a string of another brand does not. */
export type LooseAccountKey = LooseBrand<"AccountKey">;
