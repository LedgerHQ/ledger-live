import {
  AgentIntentIdSchema,
  AgentIntentPageSizeSchema,
  AgentIntentRevisionSchema,
  AgentIntentSignatureSchema,
  AgentIntentStatusSchema,
  AgentProfileInputSchema,
  AgentProfileUpdateSchema,
  AgentPubkeySchema,
} from "@domain/entity-agent-intent";
import { z } from "zod";

/** RTK Query wants an argument schema whose input is the argument type, branded values included. */
function alreadyParsed<Schema extends z.ZodType>(schema: Schema) {
  return z.custom<z.output<Schema>>(value => schema.safeParse(value).success);
}

export const AgentIntentIdArgSchema = alreadyParsed(AgentIntentIdSchema);
export const AgentPubkeyArgSchema = alreadyParsed(AgentPubkeySchema);

export const AgentIntentListArgsSchema = z.object({
  status: z.array(AgentIntentStatusSchema).min(1).optional(),
  pageSize: AgentIntentPageSizeSchema.optional(),
  agentPubkey: AgentPubkeyArgSchema.optional(),
});

export const AgentIntentListPageRequestSchema = z.object({
  queryArg: AgentIntentListArgsSchema,
  pageParam: z.string().min(1).nullable(),
});

export const AgentIntentStatsArgsSchema = z
  .object({ agentPubkey: AgentPubkeyArgSchema.optional() })
  .optional();

export const AgentIntentSwapCraftParametersSchema = z.object({
  recipient: z.string().regex(/^0x[0-9a-fA-F]{40}$/, "Expected a 0x-prefixed EVM address"),
  data: z.string().regex(/^0x(?:[0-9a-fA-F]{2})+$/, "Expected 0x-prefixed hex calldata"),
  amount: z.bigint().nonnegative(),
  gasLimit: z.int().positive(),
});

export const AgentIntentDexSwapArgsSchema = z.object({
  provider: z.string().regex(/^[a-z0-9]+$/, "Expected a Swap API provider key"),
  body: z.record(z.string(), z.unknown()),
});

export const AgentIntentSwapTransactionArgsSchema = z.object({
  provider: z.string().min(1),
  from: z.string().min(1),
  to: z.string().min(1),
  sender: z.string().regex(/^0x[0-9a-fA-F]{40}$/, "Expected a 0x-prefixed EVM address"),
  amountFrom: z.string().regex(/^\d+(?:\.\d+)?$/, "Expected a decimal amount"),
  amountFromUnits: z.bigint().positive(),
});

export const AgentIntentCraftArgsSchema = z.object({
  intentId: AgentIntentIdArgSchema,
  swap: AgentIntentSwapCraftParametersSchema.optional(),
});

export const AgentIntentSignatureSubmissionSchema = z.object({
  intentId: AgentIntentIdArgSchema,
  signature: alreadyParsed(AgentIntentSignatureSchema),
  revision: AgentIntentRevisionSchema,
});

export const CreateAgentProfileArgsSchema = z.object({
  agentPubkey: AgentPubkeyArgSchema,
  profile: AgentProfileInputSchema,
});

export const UpdateAgentProfileArgsSchema = z.object({
  agentPubkey: AgentPubkeyArgSchema,
  update: AgentProfileUpdateSchema,
});

export const AgentIntentErrorBodySchema = z.object({
  message: z.string().min(1),
  type: z.string().min(1).nullish(),
});

/**
 * The BFF's missing-profile 404 has no `type` (BACK-13655), so only its message, the SDK's
 * `MISSING_PROFILE_MESSAGE`, tells it from a gateway's 404.
 */
export const MissingAgentProfileBodySchema = z.object({
  message: z.literal("Agent profile not found."),
});
