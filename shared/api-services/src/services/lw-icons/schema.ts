import { z } from "zod";

/**
 * Thunk `extraArgument` contract for every api backed by the lw-icons CDN. The app supplies its
 * base url (`https://lw-icons.ledger.com/cdn`) at store configuration time.
 */
export const LwIconsApiExtraSchema = z.object({
  lwIconsCdnUrl: z.string().min(1),
});
