import type { $brand } from "zod";

/** A string that accepts any unbranded string and rejects a string of another Zod brand. */
export type LooseBrand<Name extends string> = string & {
  readonly [$brand]?: { [N in Name]: true };
};
