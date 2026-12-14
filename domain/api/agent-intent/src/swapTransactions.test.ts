import { configureStore } from "@reduxjs/toolkit";
import { swapApi } from "@shared/api-services";
import { createAuthMiddleware } from "@shared/auth";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { agentIntentSwapApi, agentIntentSwapTransactionBody } from "./swapTransactions";
import type { AgentIntentSwapTransactionArgs } from "./types";

const SWAP_API_BASE_URL = "https://swap.test";
const SENDER = "0x1111111111111111111111111111111111111111";
const EIGHTEEN_DECIMAL_UNITS = 12_345_678_901_234_567n;

const swapTransaction: AgentIntentSwapTransactionArgs = {
  provider: "lifi",
  from: "ethereum",
  to: "ethereum/erc20/usd__coin",
  sender: SENDER,
  amountFrom: "0.012345678901234567",
  amountFromUnits: EIGHTEEN_DECIMAL_UNITS,
};

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function createStore() {
  return configureStore({
    reducer: { [swapApi.reducerPath]: swapApi.reducer },
    middleware: getDefaultMiddleware =>
      getDefaultMiddleware({
        serializableCheck: false,
        thunk: {
          extraArgument: {
            getSwapApiBaseUrl: () => SWAP_API_BASE_URL,
            ledgerClientVersion: "test",
          },
        },
      })
        .concat(
          createAuthMiddleware({
            createAuthProvider: () => ({ withToken: ({ queryFn }) => queryFn() }),
            isFeatureEnabled: () => true,
          }),
        )
        .concat(swapApi.middleware),
  });
}

function answerWith(path: string, text: string) {
  const requests: Request[] = [];
  server.use(
    http.post(`${SWAP_API_BASE_URL}${path}`, ({ request }) => {
      requests.push(request.clone());
      return new HttpResponse(text, { headers: { "Content-Type": "application/json" } });
    }),
  );
  return requests;
}

describe("agentIntentSwapTransactionBody", () => {
  it("should write the amount in base units as an exact JSON number", () => {
    const body = agentIntentSwapTransactionBody(swapTransaction);

    expect(body).toContain('"amountFromInSmallestDenomination":12345678901234567}');
    expect(JSON.parse(body)).toMatchObject({
      provider: "lifi",
      from: "ethereum",
      to: "ethereum/erc20/usd__coin",
      address: SENDER,
      refundAddress: SENDER,
      amountFrom: "0.012345678901234567",
    });
  });
});

describe("buildAgentIntentDexSwap", () => {
  it("should post the body to the provider's endpoint and keep a large value exact", async () => {
    const requests = answerWith(
      "/oneinch/swap",
      '{"swapResponse":{"to":"0xabc","data":"0x00","value":12345678901234567,"gasLimit":195046}}',
    );

    const result = await createStore()
      .dispatch(
        agentIntentSwapApi.endpoints.buildAgentIntentDexSwap.initiate({
          provider: "oneinch",
          body: { amount: "0.5", slippage: 1 },
        }),
      )
      .unwrap();

    expect(result).toEqual({
      swapResponse: { to: "0xabc", data: "0x00", value: "12345678901234567", gasLimit: 195046 },
    });
    expect(await requests[0].json()).toEqual({ amount: "0.5", slippage: 1 });
    expect(requests[0].headers.get("content-type")).toBe("application/json");
  });

  it("should send nothing for a provider key that is not a plain path segment", async () => {
    const result = await createStore().dispatch(
      agentIntentSwapApi.endpoints.buildAgentIntentDexSwap.initiate({
        provider: "../quote",
        body: {},
      }),
    );

    expect(result.error).toMatchObject({
      status: "CUSTOM_ERROR",
      data: { schemaName: "argSchema" },
    });
  });
});

describe("requestAgentIntentSwapTransaction", () => {
  it("should post the swap to /swap with the exact base units", async () => {
    const requests = answerWith(
      "/swap",
      '{"payinAddress":"0xabc","extraTransactionParametersType":"EVM_CALLDATA","extraTransactionParameters":"0x00"}',
    );

    const result = await createStore()
      .dispatch(
        agentIntentSwapApi.endpoints.requestAgentIntentSwapTransaction.initiate(swapTransaction),
      )
      .unwrap();

    expect(result).toMatchObject({ payinAddress: "0xabc" });
    expect(await requests[0].text()).toBe(agentIntentSwapTransactionBody(swapTransaction));
  });

  it.each([
    ["a zero amount", { amountFromUnits: 0n }],
    ["a sender that is not an EVM address", { sender: "0x1234" }],
    ["an amount that is not decimal", { amountFrom: "1e18" }],
  ])("should send nothing for %s", async (_, override) => {
    const result = await createStore().dispatch(
      agentIntentSwapApi.endpoints.requestAgentIntentSwapTransaction.initiate({
        ...swapTransaction,
        ...override,
      }),
    );

    expect(result.error).toMatchObject({
      status: "CUSTOM_ERROR",
      data: { schemaName: "argSchema" },
    });
  });
});
