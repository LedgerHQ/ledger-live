import type { z } from "zod";
import type { LwIconsApiExtraSchema } from "./schema";

/** Slice of the Redux thunk `extraArgument` owned by the lw-icons service. */
export type LwIconsApiExtra = z.infer<typeof LwIconsApiExtraSchema>;
