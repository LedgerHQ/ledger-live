import BigNumber from "bignumber.js";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import type { SwapPayloadRequestData } from "../utils/types";
import { retrieveSwapPayload } from "./retrieveSwapPayload";

const baseUrl = "https://swap.test/v5";
const context = { baseUrl };

const payloadData = {
  provider: "changelly",
  deviceTransactionId: "tx-id",
  fromAccountAddress: "from-address",
  toAccountAddress: "to-address",
  fromAccountCurrency: "bitcoin",
  toAccountCurrency: "ethereum",
  amount: "1",
  amountInAtomicUnit: new BigNumber("100000000"),
};

const server = setupServer();
const endpoints = { swap: jest.fn<Response, [{ request: Request }]>() };

function swapRequest(): Request {
  return endpoints.swap.mock.calls[0][0].request;
}

describe("retrieveSwapPayload", () => {
  beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
  afterEach(() => server.resetHandlers());
  afterAll(() => server.close());

  beforeEach(() => {
    endpoints.swap.mockReset().mockImplementation(() =>
      HttpResponse.json({
        binaryPayload: "binary",
        signature: "signature",
        payinAddress: "payin",
        swapId: "swap-id",
      }),
    );
    server.use(http.post(`${baseUrl}/swap`, endpoints.swap));
  });

  it("should send x-ledger-client-v4-ux header when wallet40Ux flag is true", async () => {
    await retrieveSwapPayload(context, { ...payloadData, flags: { wallet40Ux: true } });

    expect(swapRequest().headers.get("x-ledger-client-v4-ux")).toBe("true");
    expect(swapRequest().headers.has("x-correlation-id")).toBe(false);
  });

  it("should not send the swap headers when wallet40Ux flag is missing", async () => {
    await retrieveSwapPayload(context, payloadData);

    expect(swapRequest().headers.has("x-ledger-client-v4-ux")).toBe(false);
    expect(swapRequest().headers.has("x-correlation-id")).toBe(false);
  });

  it("should not send the swap headers when wallet40Ux flag is false", async () => {
    await retrieveSwapPayload(context, { ...payloadData, flags: { wallet40Ux: false } });

    expect(swapRequest().headers.has("x-ledger-client-v4-ux")).toBe(false);
    expect(swapRequest().headers.has("x-correlation-id")).toBe(false);
  });

  it("should send x-correlation-id header when correlationId is provided", async () => {
    await retrieveSwapPayload(context, { ...payloadData, correlationId: "corr-123" });

    expect(swapRequest().headers.get("x-correlation-id")).toBe("corr-123");
    expect(swapRequest().headers.has("x-ledger-client-v4-ux")).toBe(false);
  });

  it("should send both x-correlation-id and x-ledger-client-v4-ux when both are set", async () => {
    await retrieveSwapPayload(context, {
      ...payloadData,
      correlationId: "corr-456",
      flags: { wallet40Ux: true },
    });

    expect(swapRequest().headers.get("x-correlation-id")).toBe("corr-456");
    expect(swapRequest().headers.get("x-ledger-client-v4-ux")).toBe("true");
  });

  it("should post the request to the context base URL and map the response", async () => {
    endpoints.swap.mockImplementation(() =>
      HttpResponse.json({
        binaryPayload: "binary",
        signature: "signature",
        payinAddress: "payin",
        swapId: "swap-id",
        payinExtraId: "extra-id",
        extraTransactionParameters: "extra-params",
        ignoredField: "ignored",
      }),
    );

    const result = await retrieveSwapPayload(context, {
      ...payloadData,
      quoteId: "quote-id",
      correlationId: "corr-789",
      flags: { wallet40Ux: true },
    });

    expect(endpoints.swap).toHaveBeenCalledTimes(1);
    expect(new URL(swapRequest().url).pathname).toBe("/v5/swap");
    expect(await swapRequest().json()).toEqual({
      provider: "changelly",
      deviceTransactionId: "tx-id",
      from: "bitcoin",
      to: "ethereum",
      address: "to-address",
      refundAddress: "from-address",
      amountFrom: "1",
      amountFromInSmallestDenomination: "100000000",
      rateId: "quote-id",
    });
    expect(result).toEqual({
      binaryPayload: "binary",
      signature: "signature",
      payinAddress: "payin",
      swapId: "swap-id",
      payinExtraId: "extra-id",
      extraTransactionParameters: "extra-params",
    });
  });

  it("should send the new token id as the target currency when it is set", async () => {
    await retrieveSwapPayload(context, { ...payloadData, toNewTokenId: "ethereum/erc20/usdt" });

    expect(await swapRequest().json()).toMatchObject({ to: "ethereum/erc20/usdt" });
  });

  it("should send a large atomic amount in plain notation", async () => {
    await retrieveSwapPayload(context, {
      ...payloadData,
      amountInAtomicUnit: new BigNumber("1000000000000000000000"),
    });

    expect(await swapRequest().json()).toMatchObject({
      amountFromInSmallestDenomination: "1000000000000000000000",
    });
  });

  it("should accept an atomic amount that JSON transport turned into a string", async () => {
    const amountInAtomicUnit = JSON.parse(JSON.stringify(new BigNumber("1000000000000000000000")));

    await retrieveSwapPayload(context, { ...payloadData, amountInAtomicUnit });

    expect(await swapRequest().json()).toMatchObject({
      amountFromInSmallestDenomination: "1000000000000000000000",
    });
  });

  it("should reject without a request when the atomic amount is missing", async () => {
    const { amountInAtomicUnit: _amountInAtomicUnit, ...dataWithoutAmount } = payloadData;

    await expect(
      retrieveSwapPayload(context, dataWithoutAmount as SwapPayloadRequestData),
    ).rejects.toThrow(TypeError);
    expect(endpoints.swap).not.toHaveBeenCalled();
  });

  it("should omit the rate id when there is no quote id", async () => {
    await retrieveSwapPayload(context, payloadData);

    const body = await swapRequest().json();
    expect(body.rateId).toBeUndefined();
    expect(body.to).toBe("ethereum");
  });

  it("should reject without a partial payload when the server answers an HTTP error", async () => {
    endpoints.swap.mockImplementation(() =>
      HttpResponse.json({ message: "bad request" }, { status: 422 }),
    );

    await expect(retrieveSwapPayload(context, payloadData)).rejects.toMatchObject({
      response: { status: 422 },
    });
    expect(endpoints.swap).toHaveBeenCalledTimes(1);
  });
});
