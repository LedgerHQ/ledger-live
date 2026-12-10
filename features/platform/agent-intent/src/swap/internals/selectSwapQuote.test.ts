import { SwapBlockedError } from "../errors";
import { selectSwapQuote } from "./selectSwapQuote";

const ONEINCH_ROUTER = "0x111111125421ca6dc452d289314280a0f8842a65";
const USDT_CONTRACT = "0xdac17f958d2ee523a2206206994597c13d831ec7";
const request = { provider: "lifi", amountFrom: "0.1" };

const approveCalldata = (spender: string, amount = 1_000_000n) =>
  `0x095ea7b3${spender.slice(2).padStart(64, "0")}${amount.toString(16).padStart(64, "0")}`;

const rawQuote = (overrides: Record<string, unknown> = {}) => ({
  provider: "lifi",
  providerType: "CEX",
  type: "float",
  amountFrom: 0.1,
  amountTo: 266.4,
  exchangeRate: 2664,
  slippage: 2,
  networkFees: { gasLimit: "470843", currency: "ethereum" },
  tags: { isRegistrationRequired: false, isTokenApprovalRequired: false },
  ...overrides,
});

function blockOf(select: () => unknown): SwapBlockedError {
  try {
    select();
  } catch (error) {
    if (error instanceof SwapBlockedError) return error;
    throw error;
  }
  throw new Error("Expected the quote to be blocked");
}

describe("selectSwapQuote against a production response", () => {
  const production = [
    {
      provider: "oneinch",
      providerType: "DEX",
      type: "float",
      amountTo: 266.400747,
      amountFrom: 0.1,
      exchangeRate: 2664.00747,
      slippage: 2.5,
      networkFees: { gasLimit: "227393", currency: "ethereum" },
      tags: { isRegistrationRequired: false, isTokenApprovalRequired: false },
    },
    {
      provider: "lifi",
      providerType: "CEX",
      type: "float",
      amountTo: 266.090015,
      amountFrom: 0.1,
      exchangeRate: 2660.90015,
      slippage: 2.0,
      slippageInfo: { default: 2.0, minSlippage: 0.0, maxSlippage: 2.0 },
      networkFees: { gasLimit: "470843", currency: "ethereum" },
      payoutNetworkFees: { value: 0.39653, currency: "ethereum/erc20/usd__coin" },
      tags: { isRegistrationRequired: false, isTokenApprovalRequired: false },
    },
  ];

  it("should decode the aggregator quote", () => {
    expect(selectSwapQuote(production, request)).toEqual({
      provider: "lifi",
      providerType: "CEX",
      type: "float",
      fromAmount: "0.1",
      toAmount: "266.090015",
      exchangeRate: "2660.90015",
      slippage: 2,
      gasLimit: "470843",
      approvalRequired: false,
    });
  });

  it("should keep the DEX type of a native DEX quote", () => {
    expect(selectSwapQuote(production, { ...request, provider: "oneinch" })).toMatchObject({
      providerType: "DEX",
      toAmount: "266.400747",
    });
  });
});

describe("selectSwapQuote", () => {
  it("should ignore other providers' rows", () => {
    const quote = selectSwapQuote(
      [rawQuote({ provider: "oneinch", amountTo: 1 }), rawQuote({ amountTo: 2 })],
      request,
    );

    expect(quote.provider).toBe("lifi");
    expect(quote.toAmount).toBe("2");
  });

  it("should match the provider whatever its case", () => {
    expect(selectSwapQuote([rawQuote()], { ...request, provider: "LiFi" }).provider).toBe("lifi");
  });

  it("should prefer the float rate, which is the one /swap prices", () => {
    const quote = selectSwapQuote(
      [rawQuote({ type: "fixed", amountTo: 9 }), rawQuote({ type: "float", amountTo: 8 })],
      request,
    );

    expect(quote.toAmount).toBe("8");
  });

  it("should take the requested amount when the quote omits the amount it sells", () => {
    expect(
      selectSwapQuote([rawQuote({ amountFrom: undefined })], { ...request, amountFrom: "0.25" })
        .fromAmount,
    ).toBe("0.25");
  });

  it("should write a tiny amount as plain decimal text, not in exponent notation", () => {
    expect(selectSwapQuote([rawQuote({ amountTo: 1e-7 })], request).toAmount).toBe("0.0000001");
  });

  it("should block a pair the provider has no quote for as no_route", () => {
    expect(
      blockOf(() => selectSwapQuote([rawQuote({ provider: "oneinch" })], request)).reason,
    ).toBe("no_route");
  });

  it.each([
    ["amount_off_limits", "amount_out_of_range"],
    ["amount_too_low", "amount_out_of_range"],
    ["pair_not_supported", "no_route"],
    ["anything_else", "no_route"],
  ])("should map the provider error %s to %s", (code, reason) => {
    const error = blockOf(() =>
      selectSwapQuote([{ provider: "lifi", type: "float", code, message: "no" }], request),
    );

    expect(error.reason).toBe(reason);
  });

  it("should require an approval the allowance or the tags ask for", () => {
    expect(
      selectSwapQuote([rawQuote({ tokenAllowanceData: { isApproved: false } })], request)
        .approvalRequired,
    ).toBe(true);
    expect(
      selectSwapQuote([rawQuote({ tags: { isTokenApprovalRequired: true } })], request)
        .approvalRequired,
    ).toBe(true);
    expect(
      selectSwapQuote(
        [
          rawQuote({
            tags: { isTokenApprovalRequired: true },
            tokenAllowanceData: { isApproved: true },
          }),
        ],
        request,
      ).approvalRequired,
    ).toBe(false);
  });

  describe("the allowance a native DEX transaction is checked against", () => {
    const allowance = {
      isApproved: true,
      approvedAmount: "2873792",
      approvalTransaction: { to: USDT_CONTRACT, calldata: approveCalldata(ONEINCH_ROUTER) },
    };

    it("should name the spender, the token and the amount the allowance holds", () => {
      const quote = selectSwapQuote([rawQuote({ tokenAllowanceData: allowance })], request);

      expect(quote.allowanceSpender).toBe(ONEINCH_ROUTER);
      expect(quote.allowanceToken).toBe(USDT_CONTRACT);
      expect(quote.allowanceAmount).toBe(2_873_792n);
      expect(quote.approvalRequired).toBe(false);
    });

    it("should keep the amount and calldata of the quote's approval, so a reset can be sent unchanged", () => {
      const revoke = approveCalldata(ONEINCH_ROUTER, 0n);
      const quote = selectSwapQuote(
        [
          rawQuote({
            tokenAllowanceData: {
              isApproved: false,
              approvedAmount: "1000000",
              approvalTransaction: { to: USDT_CONTRACT, calldata: revoke, gasLimit: 0 },
            },
          }),
        ],
        request,
      );

      expect(quote.approvalAmount).toBe(0n);
      expect(quote.approvalCalldata).toBe(revoke);
    });

    it("should keep the spender of an approval with trailing bytes, but give it no amount", () => {
      const calldata = `${approveCalldata(ONEINCH_ROUTER)}00`;
      const quote = selectSwapQuote(
        [rawQuote({ tokenAllowanceData: { isApproved: true, approvalTransaction: { calldata } } })],
        request,
      );

      expect(quote.allowanceSpender).toBe(ONEINCH_ROUTER);
      expect(quote).not.toHaveProperty("approvalAmount");
      expect(quote).not.toHaveProperty("approvalCalldata");
    });

    it.each([["1.5"], [-1], [null]])("should read no allowance amount from %j", approvedAmount => {
      const quote = selectSwapQuote(
        [rawQuote({ tokenAllowanceData: { isApproved: false, approvedAmount } })],
        request,
      );

      expect(quote).not.toHaveProperty("allowanceAmount");
    });

    it("should name no token when the approval has no valid target", () => {
      const quote = selectSwapQuote(
        [
          rawQuote({
            tokenAllowanceData: {
              isApproved: true,
              approvalTransaction: { to: "0x1234", calldata: approveCalldata(ONEINCH_ROUTER) },
            },
          }),
        ],
        request,
      );

      expect(quote.allowanceSpender).toBe(ONEINCH_ROUTER);
      expect(quote).not.toHaveProperty("allowanceToken");
    });

    it("should lowercase a spender written in mixed case", () => {
      const calldata = `0x095ea7b3${"0".repeat(24)}111111125421CA6DC452D289314280A0F8842A65${"0".repeat(64)}`;

      expect(
        selectSwapQuote(
          [
            rawQuote({
              tokenAllowanceData: { isApproved: true, approvalTransaction: { calldata } },
            }),
          ],
          request,
        ).allowanceSpender,
      ).toBe(ONEINCH_ROUTER);
    });

    it.each([
      ["a call that is not an approve", `0xa9059cbb${"0".repeat(128)}`],
      ["calldata too short to hold a spender", "0x095ea7b3abcd"],
      ["a spender word that is not hex", `0x095ea7b3${"z".repeat(64)}${"0".repeat(64)}`],
    ])("should read no spender from %s", (_, calldata) => {
      const quote = selectSwapQuote(
        [rawQuote({ tokenAllowanceData: { isApproved: true, approvalTransaction: { calldata } } })],
        request,
      );

      expect(quote).not.toHaveProperty("allowanceSpender");
    });

    it("should note that the router pulls the sale through an allowance, so no value is paid", () => {
      expect(
        selectSwapQuote([rawQuote({ tokenAllowanceData: { isApproved: true } })], request)
          .pullsThroughAllowance,
      ).toBe(true);
      expect(selectSwapQuote([rawQuote()], request)).not.toHaveProperty("pullsThroughAllowance");
    });
  });

  it("should keep the provider's custom fields so they can be posted back unchanged", () => {
    const customFields = { "@type": "VeloraSwapCustomFields", priceRoute: '{"hmac":"x"}' };

    expect(selectSwapQuote([rawQuote({ customFields })], request).customFields).toEqual(
      customFields,
    );
  });

  it("should flag a quote that needs a permit signature", () => {
    expect(
      selectSwapQuote([rawQuote({ customFields: { permitData: { spender: "0x1" } } })], request)
        .permitRequired,
    ).toBe(true);
    expect(selectSwapQuote([rawQuote()], request)).not.toHaveProperty("permitRequired");
  });

  it.each([{}, "nope", [{ provider: "lifi", providerType: "CEX" }]])(
    "should block the malformed response %j as quote_unavailable",
    payload => {
      expect(blockOf(() => selectSwapQuote(payload, request)).reason).toBe("quote_unavailable");
    },
  );
});
