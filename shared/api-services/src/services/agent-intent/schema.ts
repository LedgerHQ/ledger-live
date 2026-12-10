import { z } from "zod";

/** Thunk `extraArgument` contract for the Agent Intent BFF. */
export const AgentIntentApiExtraSchema = z.object({
  agentIntentBffUrl: z.string().trim(),
});
