import { z } from "zod";

/** Thunk `extraArgument` contract for every lw-icons-backed api: the CDN root the manifest and images sit under. */
export const LwIconsApiExtraSchema = z.object({
  lwIconsCdnUrl: z.string().trim().min(1),
});
