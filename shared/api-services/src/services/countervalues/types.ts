import type { z } from "zod";
import type { CVS_LANGUAGES } from "./constants";
import type { CvsApiExtraSchema } from "./schema";

/** Slice of the Redux thunk `extraArgument` owned by the Countervalues Service. */
export type CvsApiExtra = z.infer<typeof CvsApiExtraSchema>;

export type CvsLanguage = (typeof CVS_LANGUAGES)[number];
