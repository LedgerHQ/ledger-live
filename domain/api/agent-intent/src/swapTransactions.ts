import { swapApi } from "@shared/api-services";
import { describeSchemaFailure } from "./internals/schemaFailure";
import { parseJsonKeepingLargeIntegers } from "./internals/largeIntegerJson";
import { AgentIntentDexSwapArgsSchema, AgentIntentSwapTransactionArgsSchema } from "./schema";
import type { AgentIntentDexSwapArgs, AgentIntentSwapTransactionArgs } from "./types";

const JSON_HEADERS = { Accept: "application/json", "Content-Type": "application/json" };
const UNUSED_EXCHANGE_APP_NONCE = "1";

async function readExactJson(response: Response): Promise<unknown> {
  return parseJsonKeepingLargeIntegers(await response.text());
}

export function agentIntentSwapTransactionBody({
  provider,
  from,
  to,
  sender,
  amountFrom,
  amountFromUnits,
}: AgentIntentSwapTransactionArgs): string {
  const fields = JSON.stringify({
    provider,
    deviceTransactionId: UNUSED_EXCHANGE_APP_NONCE,
    from,
    to,
    address: sender,
    refundAddress: sender,
    amountFrom,
  });
  return `${fields.slice(0, -1)},"amountFromInSmallestDenomination":${amountFromUnits.toString()}}`;
}

export const agentIntentSwapApi = swapApi.injectEndpoints({
  endpoints: build => ({
    buildAgentIntentDexSwap: build.mutation<unknown, AgentIntentDexSwapArgs>({
      query: ({ provider, body }) => ({
        url: `/${provider}/swap`,
        method: "POST",
        headers: JSON_HEADERS,
        body: JSON.stringify(body),
        responseHandler: readExactJson,
      }),
      argSchema: AgentIntentDexSwapArgsSchema,
      catchSchemaFailure: describeSchemaFailure,
    }),

    requestAgentIntentSwapTransaction: build.mutation<unknown, AgentIntentSwapTransactionArgs>({
      query: args => ({
        url: "/swap",
        method: "POST",
        headers: JSON_HEADERS,
        body: agentIntentSwapTransactionBody(args),
        responseHandler: readExactJson,
      }),
      argSchema: AgentIntentSwapTransactionArgsSchema,
      catchSchemaFailure: describeSchemaFailure,
    }),
  }),
});
