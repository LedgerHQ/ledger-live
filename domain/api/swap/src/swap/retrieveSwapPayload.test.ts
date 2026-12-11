import axios from "axios";
import BigNumber from "bignumber.js";
import { retrieveSwapPayload } from "./retrieveSwapPayload";

jest.mock("axios");

describe("retrieveSwapPayload", () => {
  const post = jest.fn();
  const mockedAxios = jest.mocked(axios);
  const context = { baseUrl: "https://swap.ledger.com/v5" };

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

  beforeEach(() => {
    jest.clearAllMocks();
    mockedAxios.create.mockReturnValue({ post } as never);
    post.mockResolvedValue({
      data: {
        binaryPayload: "binary",
        signature: "signature",
        payinAddress: "payin",
        swapId: "swap-id",
      },
    });
  });

  it("sends x-ledger-client-v4-ux header when wallet40Ux flag is true", async () => {
    await retrieveSwapPayload(context, { ...payloadData, flags: { wallet40Ux: true } });

    expect(post).toHaveBeenCalledWith(
      "https://swap.ledger.com/v5/swap",
      expect.any(Object),
      expect.objectContaining({
        headers: {
          "x-ledger-client-v4-ux": "true",
        },
      }),
    );
  });

  it("does not send request headers when wallet40Ux flag is missing", async () => {
    await retrieveSwapPayload(context, payloadData);

    expect(post).toHaveBeenCalledWith(
      "https://swap.ledger.com/v5/swap",
      expect.any(Object),
      undefined,
    );
  });

  it("does not send request headers when wallet40Ux flag is false", async () => {
    await retrieveSwapPayload(context, { ...payloadData, flags: { wallet40Ux: false } });

    expect(post).toHaveBeenCalledWith(
      "https://swap.ledger.com/v5/swap",
      expect.any(Object),
      undefined,
    );
  });

  it("sends x-correlation-id header when correlationId is provided", async () => {
    await retrieveSwapPayload(context, { ...payloadData, correlationId: "corr-123" });

    expect(post).toHaveBeenCalledWith(
      "https://swap.ledger.com/v5/swap",
      expect.any(Object),
      expect.objectContaining({
        headers: {
          "x-correlation-id": "corr-123",
        },
      }),
    );
  });

  it("sends both x-correlation-id and x-ledger-client-v4-ux when both are set", async () => {
    await retrieveSwapPayload(context, {
      ...payloadData,
      correlationId: "corr-456",
      flags: { wallet40Ux: true },
    });

    expect(post).toHaveBeenCalledWith(
      "https://swap.ledger.com/v5/swap",
      expect.any(Object),
      expect.objectContaining({
        headers: {
          "x-correlation-id": "corr-456",
          "x-ledger-client-v4-ux": "true",
        },
      }),
    );
  });

  it("posts the request to the context base URL and maps the response", async () => {
    post.mockResolvedValue({
      data: {
        binaryPayload: "binary",
        signature: "signature",
        payinAddress: "payin",
        swapId: "swap-id",
        payinExtraId: "extra-id",
        extraTransactionParameters: "extra-params",
        ignoredField: "ignored",
      },
    });

    const result = await retrieveSwapPayload(context, {
      ...payloadData,
      quoteId: "quote-id",
      correlationId: "corr-789",
      flags: { wallet40Ux: true },
    });

    expect(mockedAxios.create).toHaveBeenCalledWith({ baseURL: "https://swap.ledger.com/v5" });
    expect(post).toHaveBeenCalledWith(
      "https://swap.ledger.com/v5/swap",
      {
        provider: "changelly",
        deviceTransactionId: "tx-id",
        from: "bitcoin",
        to: "ethereum",
        address: "to-address",
        refundAddress: "from-address",
        amountFrom: "1",
        amountFromInSmallestDenomination: "100000000",
        rateId: "quote-id",
      },
      {
        headers: {
          "x-correlation-id": "corr-789",
          "x-ledger-client-v4-ux": "true",
        },
      },
    );
    expect(result).toEqual({
      binaryPayload: "binary",
      signature: "signature",
      payinAddress: "payin",
      swapId: "swap-id",
      payinExtraId: "extra-id",
      extraTransactionParameters: "extra-params",
    });
  });

  it("sends the new token id as the target currency when it is set", async () => {
    await retrieveSwapPayload(context, { ...payloadData, toNewTokenId: "ethereum/erc20/usdt" });

    expect(post).toHaveBeenCalledWith(
      "https://swap.ledger.com/v5/swap",
      expect.objectContaining({ to: "ethereum/erc20/usdt" }),
      undefined,
    );
  });
});
