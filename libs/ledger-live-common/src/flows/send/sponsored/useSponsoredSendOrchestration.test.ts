/**
 * @jest-environment jsdom
 */
import { act, renderHook } from "@testing-library/react";
import { log } from "@ledgerhq/logs";
import { getSponsoredCoinApi } from "../../../bridge/generic-coin-framework/sponsored";
import type {
  EnergyRentRequest,
  RentOrderRejection,
  RentPayment,
} from "../../../bridge/generic-coin-framework/sponsored";
import {
  PENDING_RENT_EXPIRY_MARGIN_MS as PAYMENT_EXPIRY_MARGIN_MS,
  getPendingRent,
  recordPendingRent,
  resetPendingRentsForTests,
} from "./pendingRents";
import { SPONSORED_FAILURE_KIND, SPONSORED_PHASE, type ApprovedSponsoredOffer } from "./types";
import { TRX_APPROVED_OFFER, TRX_FEE_ASSET, USDT_APPROVED_OFFER } from "./fixtures/approvedOffer";
import { useSponsoredSendOrchestration } from "./useSponsoredSendOrchestration";

jest.mock("../../../bridge/generic-coin-framework/sponsored", () => ({
  getSponsoredCoinApi: jest.fn(),
}));
jest.mock("@ledgerhq/logs", () => ({ log: jest.fn() }));

const mockGetSponsoredCoinApi = jest.mocked(getSponsoredCoinApi);

const rentRequest: EnergyRentRequest = {
  payerAddress: "TPayer",
  receiverAddress: "TReceiver",
  energy: 1_000n,
  durationSeconds: 3_600,
};

const USDT_ASSET = {
  type: "trc20",
  assetReference: "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t",
  unit: { name: "USDT", code: "USDT", magnitude: 6 },
};
const RENT_PAYMENT: RentPayment = { asset: USDT_ASSET, amount: 3_200_000n };
const REVIEW_FEE = 3_200_000n;

const PAYMENT_EXPIRES_AT = Date.now() + 6 * 60_000;
const RETRY_UNLOCKS_AT = PAYMENT_EXPIRES_AT + PAYMENT_EXPIRY_MARGIN_MS;

const rentOrder = (overrides: Record<string, unknown> = {}) => ({
  orderId: "o1",
  transaction: {},
  payCoinCode: "USDT",
  payCoinAmt: "3.2",
  paymentExpiresAt: PAYMENT_EXPIRES_AT,
  ...overrides,
});

const makeSeam = (overrides: Record<string, unknown> = {}) => ({
  feeOptionId: "sponsored-fixture",
  providerName: "Provider",
  providerTermsUrl: "https://provider.example/terms",
  waivesErrorKeys: [],
  waivesWarningKeys: [],
  reservationDedupKey: jest.fn().mockReturnValue("1.5"),
  listFeeOptions: jest.fn(),
  estimateSponsoredFeeQuote: jest.fn(),
  checkEligibility: jest.fn().mockResolvedValue("allowed"),
  paysFeeIn: jest.fn().mockReturnValue(true),
  buildEnergyRentRequest: jest.fn().mockResolvedValue(rentRequest),
  craftEnergyRentTransaction: jest.fn().mockResolvedValue(rentOrder()),
  classifyRentOrderError: jest.fn().mockReturnValue(null),
  submitEnergyRentPayment: jest.fn().mockResolvedValue(undefined),
  awaitEnergyDelivery: jest.fn().mockResolvedValue(undefined),
  getEnergyRentStatus: jest.fn(),
  isEnergyDelivered: jest.fn().mockResolvedValue(false),
  getEnergyRentSignaturePayload: jest
    .fn()
    .mockReturnValue({ toSign: "0adeadbeef", paymentTxId: "txA" }),
  buildSignedEnergyRentTransaction: jest.fn().mockReturnValue({ signed: true }),
  rentPayment: jest.fn().mockReturnValue(RENT_PAYMENT),
  ...overrides,
});

const sendIntent = {
  type: "send",
  sender: "TPayer",
  recipient: "TReceiver",
  asset: { type: "trc20", assetReference: USDT_ASSET.assetReference },
  amount: 1_000_000n,
};

const REVIEW_OFFER: ApprovedSponsoredOffer = {
  ...USDT_APPROVED_OFFER,
  asset: USDT_ASSET,
  rent: REVIEW_FEE,
  transfer: {
    sender: sendIntent.sender,
    recipient: sendIntent.recipient,
    asset: sendIntent.asset,
    amount: sendIntent.amount,
  },
};

const reserveRentPayment = jest.fn();
const getRentShortfall = jest.fn();
const isAmountCovered = jest.fn();

const defaultParams = {
  network: "tron",
  kind: "local",
  intent: sendIntent,
  getRentShortfall,
  isAmountCovered,
  reserveRentPayment,
};

beforeEach(() => {
  jest.clearAllMocks();
  reserveRentPayment.mockReset();
  getRentShortfall.mockReset().mockReturnValue(null);
  isAmountCovered.mockReset().mockReturnValue(true);
  resetPendingRentsForTests();
});

function withClockAt<T>(now: number, fn: () => T): T {
  const clock = jest.spyOn(Date, "now").mockReturnValue(now);
  try {
    return fn();
  } finally {
    clock.mockRestore();
  }
}

test("craft failure sets phase FAILED / failureKind RENT_PAYMENT and logs the error", async () => {
  const error = new Error("craft boom");
  const seam = makeSeam({
    craftEnergyRentTransaction: jest.fn().mockRejectedValue(error),
  });
  mockGetSponsoredCoinApi.mockResolvedValue(seam);

  const { result } = renderHook(() => useSponsoredSendOrchestration(defaultParams));

  await act(async () => {
    await result.current.actions.craftRent(REVIEW_OFFER);
  });

  expect(result.current.state.phase).toBe(SPONSORED_PHASE.FAILED);
  expect(result.current.state.failureKind).toBe(SPONSORED_FAILURE_KIND.RENT_PAYMENT);
  expect(result.current.state.rentOrderRejection).toBeNull();
  expect(result.current.state.retryLockedUntil).toBeNull();
  expect(log).toHaveBeenCalledWith("sponsored-send", "rent order failed", { error });
});

test("a craft failure the seam explains keeps its reason", async () => {
  const error = new Error("short");
  const rejection: RentOrderRejection = { reason: "insufficientBalance" };
  const seam = makeSeam({
    buildEnergyRentRequest: jest.fn().mockRejectedValue(error),
    classifyRentOrderError: jest.fn().mockReturnValue(rejection),
  });
  mockGetSponsoredCoinApi.mockResolvedValue(seam);

  const { result } = renderHook(() => useSponsoredSendOrchestration(defaultParams));

  await act(async () => {
    await result.current.actions.craftRent(REVIEW_OFFER);
  });

  expect(seam.classifyRentOrderError).toHaveBeenCalledWith(error);
  expect(result.current.state.failureKind).toBe(SPONSORED_FAILURE_KIND.RENT_PAYMENT);
  expect(result.current.state.rentOrderRejection).toEqual(rejection);
});

describe("a balance that can't pay the rent once pending sends are counted", () => {
  const craft = async (seam: ReturnType<typeof makeSeam>) => {
    mockGetSponsoredCoinApi.mockResolvedValue(seam);
    const { result } = renderHook(() => useSponsoredSendOrchestration(defaultParams));
    await act(async () => {
      await result.current.actions.craftRent(REVIEW_OFFER);
    });
    return result;
  };

  test("orders nothing when the approved rent doesn't fit", async () => {
    getRentShortfall.mockReturnValue("feeToken");
    const seam = makeSeam();

    const result = await craft(seam);

    expect(getRentShortfall).toHaveBeenCalledWith(
      { asset: USDT_ASSET, amount: REVIEW_FEE },
      REVIEW_OFFER.networkFees,
    );
    expect(seam.buildEnergyRentRequest).not.toHaveBeenCalled();
    expect(seam.craftEnergyRentTransaction).not.toHaveBeenCalled();
    expect(result.current.state.phase).toBe(SPONSORED_PHASE.FAILED);
    expect(result.current.state.rentOrderRejection).toEqual({ reason: "insufficientBalance" });
  });

  test("asks for no signature when the order's own price doesn't fit", async () => {
    const dearer: RentPayment = { asset: USDT_ASSET, amount: REVIEW_FEE + 100_000n };
    getRentShortfall.mockImplementation((rent: RentPayment) =>
      rent.amount > REVIEW_FEE ? "native" : null,
    );
    const seam = makeSeam({ rentPayment: jest.fn().mockReturnValue(dearer) });

    const result = await craft(seam);

    expect(seam.craftEnergyRentTransaction).toHaveBeenCalledTimes(1);
    expect(result.current.state.phase).toBe(SPONSORED_PHASE.FAILED);
    expect(result.current.state.toSign).toBeNull();
    expect(result.current.state.rentOrderRejection).toEqual({ reason: "insufficientBalance" });
    expect(result.current.state.failureError).toMatchObject({ shortfall: "native", rent: dearer });
  });

  test("orders nothing when the approved transfer itself doesn't fit", async () => {
    isAmountCovered.mockReturnValue(false);
    const seam = makeSeam();

    const result = await craft(seam);

    expect(isAmountCovered).toHaveBeenCalledWith(REVIEW_OFFER.transfer.amount);
    expect(seam.craftEnergyRentTransaction).not.toHaveBeenCalled();
    expect(result.current.state).toMatchObject({
      phase: SPONSORED_PHASE.FAILED,
      rentOrderRejection: { reason: "insufficientBalance" },
      failureError: { name: "SponsoredAmountShortfallError" },
    });
  });

  test("a Retry checks again, and orders once the balance covers it", async () => {
    getRentShortfall.mockReturnValueOnce("feeToken");
    const seam = makeSeam();
    const result = await craft(seam);

    act(() => {
      result.current.actions.retry();
    });
    await act(async () => {
      await result.current.actions.craftRent(null);
    });

    expect(seam.craftEnergyRentTransaction).toHaveBeenCalledTimes(1);
    expect(result.current.state.phase).toBe(SPONSORED_PHASE.RENT_SIGNING);
  });
});

describe("an order priced above the approved fee", () => {
  const OFFERED = 3_500_000n;
  const priceRose: RentOrderRejection = {
    reason: "priceAboveApproved",
    offered: { ...RENT_PAYMENT, amount: OFFERED },
  };
  const tooDear = new Error("ceiling");
  const seamPricedAbove = () =>
    makeSeam({
      craftEnergyRentTransaction: jest
        .fn()
        .mockRejectedValueOnce(tooDear)
        .mockResolvedValue(rentOrder()),
      classifyRentOrderError: jest.fn((error: unknown) => (error === tooDear ? priceRose : null)),
    });

  test("fails with the offered price, and Retry orders at it", async () => {
    const seam = seamPricedAbove();
    mockGetSponsoredCoinApi.mockResolvedValue(seam);
    const { result } = renderHook(() => useSponsoredSendOrchestration(defaultParams));
    await act(async () => {
      await result.current.actions.craftRent(REVIEW_OFFER);
    });
    expect(result.current.state.rentOrderRejection).toEqual(priceRose);

    act(() => {
      result.current.actions.retry();
    });
    expect(result.current.state.rentOrderRejection).toBeNull();
    await act(async () => {
      await result.current.actions.craftRent(REVIEW_OFFER);
    });

    expect(seam.buildEnergyRentRequest).toHaveBeenLastCalledWith(sendIntent, OFFERED, "tronify");
    expect(result.current.state.phase).toBe(SPONSORED_PHASE.RENT_SIGNING);
    expect(result.current.state.boundOffer?.rent).toBe(OFFERED);
  });

  test("accepting the price fixes a new ceiling from the next request", async () => {
    const capped = (amount: string) => ({
      ...rentRequest,
      maxPayCoinAmt: amount,
      maxPayCoinCode: "USDT",
    });
    const seam = makeSeam({
      buildEnergyRentRequest: jest
        .fn()
        .mockResolvedValueOnce(capped("3.52"))
        .mockResolvedValue(capped("3.85")),
      craftEnergyRentTransaction: jest
        .fn()
        .mockRejectedValueOnce(tooDear)
        .mockResolvedValue(rentOrder()),
      classifyRentOrderError: jest.fn((error: unknown) => (error === tooDear ? priceRose : null)),
    });
    mockGetSponsoredCoinApi.mockResolvedValue(seam);
    const { result } = renderHook(() => useSponsoredSendOrchestration(defaultParams));
    await act(async () => {
      await result.current.actions.craftRent(REVIEW_OFFER);
    });

    act(() => {
      result.current.actions.retry();
    });
    await act(async () => {
      await result.current.actions.craftRent(REVIEW_OFFER);
    });

    expect(seam.craftEnergyRentTransaction).toHaveBeenLastCalledWith(capped("3.85"), "tronify");
  });

  test("a price rise in another asset fails as a plain rent failure", async () => {
    const otherAsset: RentOrderRejection = {
      reason: "priceAboveApproved",
      offered: { asset: TRX_FEE_ASSET, amount: OFFERED },
    };
    const seam = makeSeam({
      craftEnergyRentTransaction: jest.fn().mockRejectedValue(tooDear),
      classifyRentOrderError: jest.fn().mockReturnValue(otherAsset),
    });
    mockGetSponsoredCoinApi.mockResolvedValue(seam);
    const { result } = renderHook(() => useSponsoredSendOrchestration(defaultParams));

    await act(async () => {
      await result.current.actions.craftRent(REVIEW_OFFER);
    });

    expect(result.current.state.failureKind).toBe(SPONSORED_FAILURE_KIND.RENT_PAYMENT);
    expect(result.current.state.rentOrderRejection).toBeNull();
  });

  test("a reset drops the offered price: the next cycle binds the fee approved for it", async () => {
    const seam = seamPricedAbove();
    mockGetSponsoredCoinApi.mockResolvedValue(seam);
    const { result } = renderHook(() => useSponsoredSendOrchestration(defaultParams));
    await act(async () => {
      await result.current.actions.craftRent(REVIEW_OFFER);
    });

    act(() => {
      result.current.actions.reset();
    });
    await act(async () => {
      await result.current.actions.craftRent(REVIEW_OFFER);
    });

    expect(seam.buildEnergyRentRequest).toHaveBeenLastCalledWith(sendIntent, REVIEW_FEE, "tronify");
  });

  test("a price that can't be shown fails as a plain rent failure, and Retry keeps the fee", async () => {
    const unitless = { ...priceRose, offered: { ...priceRose.offered, asset: { type: "native" } } };
    const seam = makeSeam({
      craftEnergyRentTransaction: jest
        .fn()
        .mockRejectedValueOnce(tooDear)
        .mockResolvedValue(rentOrder()),
      classifyRentOrderError: jest.fn().mockReturnValue(unitless),
    });
    mockGetSponsoredCoinApi.mockResolvedValue(seam);
    const { result } = renderHook(() => useSponsoredSendOrchestration(defaultParams));
    await act(async () => {
      await result.current.actions.craftRent(REVIEW_OFFER);
    });
    expect(result.current.state.rentOrderRejection).toBeNull();

    act(() => {
      result.current.actions.retry();
    });
    await act(async () => {
      await result.current.actions.craftRent(REVIEW_OFFER);
    });

    expect(seam.buildEnergyRentRequest).toHaveBeenLastCalledWith(sendIntent, REVIEW_FEE, "tronify");
  });
});

test.each([
  ["a signable transaction", { transaction: null }],
  ["a payment expiry", { paymentExpiresAt: undefined }],
])("a crafted order without %s fails as RENT_PAYMENT, not CRAFT_SUCCESS", async (_label, gap) => {
  const seam = makeSeam({
    craftEnergyRentTransaction: jest.fn().mockResolvedValue(rentOrder(gap)),
  });
  mockGetSponsoredCoinApi.mockResolvedValue(seam);

  const { result } = renderHook(() => useSponsoredSendOrchestration(defaultParams));

  await act(async () => {
    await result.current.actions.craftRent(REVIEW_OFFER);
  });

  expect(result.current.state.phase).toBe(SPONSORED_PHASE.FAILED);
  expect(result.current.state.failureKind).toBe(SPONSORED_FAILURE_KIND.RENT_PAYMENT);
  expect(result.current.state.order).toBeNull();
  expect(log).toHaveBeenCalledWith("sponsored-send", "rent order failed", {
    error: result.current.state.failureError,
  });
});

test("a rentPayment that throws fails the craft as RENT_PAYMENT and keeps the order out of state", async () => {
  const seam = makeSeam({
    rentPayment: jest.fn(() => {
      throw new Error("Cannot reserve an energy-rent payment of 3.2 TRX");
    }),
  });
  mockGetSponsoredCoinApi.mockResolvedValue(seam);

  const { result } = renderHook(() => useSponsoredSendOrchestration(defaultParams));

  await act(async () => {
    await result.current.actions.craftRent(REVIEW_OFFER);
  });

  expect(seam.rentPayment).toHaveBeenCalledTimes(1);
  expect(result.current.state.phase).toBe(SPONSORED_PHASE.FAILED);
  expect(result.current.state.failureKind).toBe(SPONSORED_FAILURE_KIND.RENT_PAYMENT);
  expect(result.current.state.order).toBeNull();
  expect(result.current.state.rentPayment).toBeNull();
});

test("craftRent binds the rent request to the fee approved on Review", async () => {
  const seam = makeSeam();
  mockGetSponsoredCoinApi.mockResolvedValue(seam);

  const { result } = renderHook(() => useSponsoredSendOrchestration(defaultParams));

  await act(async () => {
    await result.current.actions.craftRent(REVIEW_OFFER);
  });

  expect(seam.buildEnergyRentRequest).toHaveBeenCalledWith(sendIntent, REVIEW_FEE, "tronify");
  expect(result.current.state.phase).toBe(SPONSORED_PHASE.RENT_SIGNING);
});

test("craftRent without an approved offer fails as RENT_PAYMENT without ordering", async () => {
  const seam = makeSeam();
  mockGetSponsoredCoinApi.mockResolvedValue(seam);

  const { result } = renderHook(() => useSponsoredSendOrchestration(defaultParams));

  await act(async () => {
    await result.current.actions.craftRent(null);
  });

  expect(seam.buildEnergyRentRequest).not.toHaveBeenCalled();
  expect(seam.craftEnergyRentTransaction).not.toHaveBeenCalled();
  expect(result.current.state.phase).toBe(SPONSORED_PHASE.FAILED);
  expect(result.current.state.failureKind).toBe(SPONSORED_FAILURE_KIND.RENT_PAYMENT);
  expect(result.current.state.failureError?.name).toBe("SponsoredFeeNotApprovedError");
});

test.each<[string, ApprovedSponsoredOffer | null]>([
  ["a newer approval", { ...REVIEW_OFFER, rent: 4_000_000n }],
  ["no live approval", null],
])("a retry keeps the offer the cycle was approved at over %s", async (_label, live) => {
  const seam = makeSeam({
    craftEnergyRentTransaction: jest
      .fn()
      .mockRejectedValueOnce(new Error("craft boom"))
      .mockResolvedValue(rentOrder()),
  });
  mockGetSponsoredCoinApi.mockResolvedValue(seam);
  const { result } = renderHook(() => useSponsoredSendOrchestration(defaultParams));
  await act(async () => {
    await result.current.actions.craftRent(REVIEW_OFFER);
  });

  act(() => {
    result.current.actions.retry();
  });
  await act(async () => {
    await result.current.actions.craftRent(live);
  });

  expect(seam.buildEnergyRentRequest).toHaveBeenLastCalledWith(sendIntent, REVIEW_FEE, "tronify");
  expect(result.current.state.phase).toBe(SPONSORED_PHASE.RENT_SIGNING);
  expect(result.current.state.boundOffer).toBe(REVIEW_OFFER);
});

test("a reset lets the next cycle bind the offer approved for it", async () => {
  const seam = makeSeam();
  mockGetSponsoredCoinApi.mockResolvedValue(seam);
  const { result } = renderHook(() => useSponsoredSendOrchestration(defaultParams));
  await act(async () => {
    await result.current.actions.craftRent(REVIEW_OFFER);
  });

  act(() => {
    result.current.actions.reset();
  });
  expect(result.current.state.boundOffer).toBeNull();
  await act(async () => {
    await result.current.actions.craftRent({ ...REVIEW_OFFER, rent: 4_000_000n });
  });

  expect(seam.buildEnergyRentRequest).toHaveBeenLastCalledWith(sendIntent, 4_000_000n, "tronify");
});

test("keeps the offer approved on Review until a newer press or a reset", () => {
  const newer = { ...REVIEW_OFFER, rent: 4_000_000n };
  const { result } = renderHook(() => useSponsoredSendOrchestration(defaultParams));

  act(() => result.current.actions.approveOffer(REVIEW_OFFER));
  expect(result.current.state.reviewedOffer).toBe(REVIEW_OFFER);

  act(() => result.current.actions.approveOffer(newer));
  expect(result.current.state.reviewedOffer).toBe(newer);

  act(() => result.current.actions.reset());
  expect(result.current.state.reviewedOffer).toBeNull();
});

describe("the approved offer", () => {
  const TRX_PAYMENT: RentPayment = { asset: TRX_FEE_ASSET, amount: 2_000_000n };
  const TRX_OFFER: ApprovedSponsoredOffer = {
    ...REVIEW_OFFER,
    feeOptionId: "tronify-trx",
    asset: TRX_FEE_ASSET,
    rent: 2_000_000n,
  };

  const craftOnce = async (seam: ReturnType<typeof makeSeam>, offer = REVIEW_OFFER) => {
    mockGetSponsoredCoinApi.mockResolvedValue(seam);
    const rendered = renderHook(
      ({ intent }) => useSponsoredSendOrchestration({ ...defaultParams, intent }),
      { initialProps: { intent: sendIntent } },
    );
    await act(async () => {
      await rendered.result.current.actions.craftRent(offer);
    });
    return rendered;
  };

  const retryWith = async (
    { result }: Awaited<ReturnType<typeof craftOnce>>,
    offer: ApprovedSponsoredOffer | null = REVIEW_OFFER,
  ) => {
    act(() => {
      result.current.actions.retry();
    });
    await act(async () => {
      await result.current.actions.craftRent(offer);
    });
  };

  const failingOnce = (overrides: Record<string, unknown> = {}) =>
    makeSeam({
      craftEnergyRentTransaction: jest
        .fn()
        .mockRejectedValueOnce(new Error("craft boom"))
        .mockResolvedValue(rentOrder()),
      ...overrides,
    });

  it("passes its option to every option-aware seam call", async () => {
    const seam = makeSeam({ rentPayment: jest.fn().mockReturnValue(TRX_PAYMENT) });

    const { result } = await craftOnce(seam, TRX_OFFER);

    expect(seam.buildEnergyRentRequest).toHaveBeenCalledWith(sendIntent, 2_000_000n, "tronify-trx");
    expect(seam.craftEnergyRentTransaction).toHaveBeenCalledWith(rentRequest, "tronify-trx");
    expect(seam.rentPayment).toHaveBeenCalledWith(result.current.state.order, "tronify-trx");
    expect(result.current.state.rentPayment).toEqual(TRX_PAYMENT);
    expect(result.current.state.boundOffer).toBe(TRX_OFFER);
  });

  it("refuses an order paid in another asset than the approved one", async () => {
    const seam = makeSeam({ rentPayment: jest.fn().mockReturnValue(TRX_PAYMENT) });

    const { result } = await craftOnce(seam);

    expect(result.current.state.phase).toBe(SPONSORED_PHASE.FAILED);
    expect(result.current.state.failureError?.name).toBe("SponsoredPayAssetMismatchError");
    expect(result.current.state.order).toBeNull();
  });

  it("refuses an approval given for another transfer", async () => {
    const seam = makeSeam();

    const { result } = await craftOnce(seam, {
      ...REVIEW_OFFER,
      transfer: { ...REVIEW_OFFER.transfer, amount: 2_000_000n },
    });

    expect(seam.buildEnergyRentRequest).not.toHaveBeenCalled();
    expect(result.current.state.failureError?.name).toBe("SponsoredTransferChangedError");
  });

  it.each([
    ["the recipient", { recipient: "TOther" }],
    ["the amount", { amount: 2_000_000n }],
  ])("refuses a retry once %s alone changed", async (_label, change) => {
    const seam = failingOnce();
    const rendered = await craftOnce(seam);

    rendered.rerender({ intent: { ...sendIntent, ...change } });
    await retryWith(rendered);

    expect(seam.buildEnergyRentRequest).toHaveBeenCalledTimes(1);
    expect(rendered.result.current.state.failureError?.name).toBe("SponsoredTransferChangedError");
  });

  describe("its rent ceiling", () => {
    const requestCapped = (amount: string, code = "USDT") => ({
      ...rentRequest,
      maxPayCoinAmt: amount,
      maxPayCoinCode: code,
    });

    it("orders within the first request's ceiling", async () => {
      const seam = makeSeam({
        buildEnergyRentRequest: jest.fn().mockResolvedValue(requestCapped("3.52")),
      });

      const { result } = await craftOnce(seam);

      expect(seam.craftEnergyRentTransaction).toHaveBeenCalledWith(
        requestCapped("3.52"),
        "tronify",
      );
      expect(result.current.state.phase).toBe(SPONSORED_PHASE.RENT_SIGNING);
    });

    it("holds a retry to the first request's ceiling when the margin was raised since", async () => {
      const seam = failingOnce({
        buildEnergyRentRequest: jest
          .fn()
          .mockResolvedValueOnce(requestCapped("3.52"))
          .mockResolvedValue(requestCapped("3.84")),
      });
      const rendered = await craftOnce(seam);

      await retryWith(rendered);

      expect(seam.craftEnergyRentTransaction).toHaveBeenLastCalledWith(
        requestCapped("3.52"),
        "tronify",
      );
    });

    it("keeps a stricter ceiling a retry's request brings", async () => {
      const seam = failingOnce({
        buildEnergyRentRequest: jest
          .fn()
          .mockResolvedValueOnce(requestCapped("3.52"))
          .mockResolvedValue(requestCapped("3.40")),
      });
      const rendered = await craftOnce(seam);

      await retryWith(rendered);

      expect(seam.craftEnergyRentTransaction).toHaveBeenLastCalledWith(
        requestCapped("3.40"),
        "tronify",
      );
    });

    it("fixes the ceiling at the retry's request when the first build failed", async () => {
      const seam = makeSeam({
        buildEnergyRentRequest: jest
          .fn()
          .mockRejectedValueOnce(new Error("energy sim boom"))
          .mockResolvedValueOnce(requestCapped("3.84"))
          .mockResolvedValue(requestCapped("4.20")),
        craftEnergyRentTransaction: jest
          .fn()
          .mockRejectedValueOnce(new Error("craft boom"))
          .mockResolvedValue(rentOrder()),
      });
      const rendered = await craftOnce(seam);

      await retryWith(rendered);
      expect(seam.craftEnergyRentTransaction).toHaveBeenLastCalledWith(
        requestCapped("3.84"),
        "tronify",
      );
      await retryWith(rendered);

      expect(seam.craftEnergyRentTransaction).toHaveBeenLastCalledWith(
        requestCapped("3.84"),
        "tronify",
      );
    });

    it("refuses a retry's request capped in another asset", async () => {
      const seam = failingOnce({
        buildEnergyRentRequest: jest
          .fn()
          .mockResolvedValueOnce(requestCapped("3.52"))
          .mockResolvedValue(requestCapped("3.52", "TRX")),
      });
      const rendered = await craftOnce(seam);

      await retryWith(rendered);

      expect(rendered.result.current.state.failureError?.name).toBe(
        "SponsoredPayAssetMismatchError",
      );
    });
  });
});

test("buildEnergyRentRequest failure sets phase FAILED / failureKind RENT_PAYMENT", async () => {
  const seam = makeSeam({
    buildEnergyRentRequest: jest.fn().mockRejectedValue(new Error("energy sim boom")),
  });
  mockGetSponsoredCoinApi.mockResolvedValue(seam);

  const { result } = renderHook(() => useSponsoredSendOrchestration(defaultParams));

  await act(async () => {
    await result.current.actions.craftRent(REVIEW_OFFER);
  });

  expect(seam.craftEnergyRentTransaction).not.toHaveBeenCalled();
  expect(result.current.state.phase).toBe(SPONSORED_PHASE.FAILED);
  expect(result.current.state.failureKind).toBe(SPONSORED_FAILURE_KIND.RENT_PAYMENT);
});

test("submit failure the provider reports failed -> RENT_PAYMENT, Retry locked until the payment expires", async () => {
  const submitError = new Error("submit boom");
  const seam = makeSeam({
    submitEnergyRentPayment: jest.fn().mockRejectedValue(submitError),
    getEnergyRentStatus: jest.fn().mockResolvedValue("failed"),
  });
  mockGetSponsoredCoinApi.mockResolvedValue(seam);

  const { result } = renderHook(() => useSponsoredSendOrchestration(defaultParams));

  await act(async () => {
    await result.current.actions.craftRent(REVIEW_OFFER);
  });
  expect(result.current.state.phase).toBe(SPONSORED_PHASE.RENT_SIGNING);

  await act(async () => {
    await result.current.actions.startRentPayment("sig", "txA");
  });

  expect(seam.getEnergyRentStatus).toHaveBeenCalledWith({ orderId: "o1", payerAddress: "TPayer" });
  expect(result.current.state.phase).toBe(SPONSORED_PHASE.FAILED);
  expect(result.current.state.failureKind).toBe(SPONSORED_FAILURE_KIND.RENT_PAYMENT);
  expect(result.current.state.retryLockedUntil).toBe(RETRY_UNLOCKS_AT);
  expect(log).toHaveBeenCalledWith("sponsored-send", "rent payment submit failed", {
    error: submitError,
  });

  act(() => withClockAt(RETRY_UNLOCKS_AT - 1, () => result.current.actions.retry()));
  expect(result.current.state.phase).toBe(SPONSORED_PHASE.FAILED);

  act(() => withClockAt(RETRY_UNLOCKS_AT, () => result.current.actions.retry()));
  expect(result.current.state.phase).toBe(SPONSORED_PHASE.RENT_SIGNING);
  expect(result.current.state.retryLockedUntil).toBeNull();
});

test("a payment signed too close to its expiry is never sent, and Retry stays open", async () => {
  const seam = makeSeam();
  mockGetSponsoredCoinApi.mockResolvedValue(seam);
  const onRentPaymentBroadcast = jest.fn();

  const { result } = renderHook(() =>
    useSponsoredSendOrchestration({ ...defaultParams, onRentPaymentBroadcast }),
  );
  await act(async () => {
    await result.current.actions.craftRent(REVIEW_OFFER);
  });

  const clock = jest
    .spyOn(Date, "now")
    .mockReturnValue(PAYMENT_EXPIRES_AT - PAYMENT_EXPIRY_MARGIN_MS);
  try {
    await act(async () => {
      await result.current.actions.startRentPayment("sig", "txA");
    });
  } finally {
    clock.mockRestore();
  }

  expect(seam.buildSignedEnergyRentTransaction).not.toHaveBeenCalled();
  expect(seam.submitEnergyRentPayment).not.toHaveBeenCalled();
  expect(seam.getEnergyRentStatus).not.toHaveBeenCalled();
  expect(onRentPaymentBroadcast).not.toHaveBeenCalled();
  expect(result.current.state.failureKind).toBe(SPONSORED_FAILURE_KIND.RENT_PAYMENT);
  expect(result.current.state.failureError?.name).toBe("SponsoredPaymentExpiredError");
  expect(result.current.state.retryLockedUntil).toBeNull();
});

test("a payment signed just inside its window is sent", async () => {
  const seam = makeSeam();
  mockGetSponsoredCoinApi.mockResolvedValue(seam);
  const { result } = renderHook(() => useSponsoredSendOrchestration(defaultParams));
  await act(async () => {
    await result.current.actions.craftRent(REVIEW_OFFER);
  });

  const clock = jest
    .spyOn(Date, "now")
    .mockReturnValue(PAYMENT_EXPIRES_AT - PAYMENT_EXPIRY_MARGIN_MS - 1);
  try {
    await act(async () => {
      await result.current.actions.startRentPayment("sig", "txA");
    });
  } finally {
    clock.mockRestore();
  }

  expect(seam.submitEnergyRentPayment).toHaveBeenCalledTimes(1);
  expect(result.current.state.phase).toBe(SPONSORED_PHASE.TRANSFER);
});

test("reset while seam resolution is pending skips the irreversible payment submit", async () => {
  const seam = makeSeam();
  mockGetSponsoredCoinApi.mockResolvedValue(seam);

  const { result } = renderHook(() => useSponsoredSendOrchestration(defaultParams));

  await act(async () => {
    await result.current.actions.craftRent(REVIEW_OFFER);
  });
  expect(result.current.state.phase).toBe(SPONSORED_PHASE.RENT_SIGNING);

  await act(async () => {
    const pending = result.current.actions.startRentPayment("sig", "txA");
    result.current.actions.reset();
    await pending;
  });

  expect(seam.submitEnergyRentPayment).not.toHaveBeenCalled();
  expect(result.current.state.phase).toBe(SPONSORED_PHASE.IDLE);
});

test("closing the dialog (unmount) while seam resolution is pending skips the payment submit", async () => {
  const seam = makeSeam();
  mockGetSponsoredCoinApi.mockResolvedValue(seam);

  const { result, unmount } = renderHook(() => useSponsoredSendOrchestration(defaultParams));

  await act(async () => {
    await result.current.actions.craftRent(REVIEW_OFFER);
  });
  expect(result.current.state.phase).toBe(SPONSORED_PHASE.RENT_SIGNING);

  await act(async () => {
    const pending = result.current.actions.startRentPayment("sig", "txA");
    unmount();
    await pending;
  });

  expect(seam.submitEnergyRentPayment).not.toHaveBeenCalled();
});

test("closing the dialog (unmount) during polling aborts the delivery poll", async () => {
  let capturedSignal: AbortSignal | undefined;
  let pollStarted!: () => void;
  const started = new Promise<void>(resolve => {
    pollStarted = resolve;
  });
  const seam = makeSeam({
    awaitEnergyDelivery: jest.fn((_ref, _target, opts) => {
      capturedSignal = opts?.signal;
      pollStarted();
      return new Promise<void>(() => {});
    }),
  });
  mockGetSponsoredCoinApi.mockResolvedValue(seam);

  const { result, unmount } = renderHook(() => useSponsoredSendOrchestration(defaultParams));

  await act(async () => {
    await result.current.actions.craftRent(REVIEW_OFFER);
  });

  await act(async () => {
    void result.current.actions.startRentPayment("sig", "txA");
    await started;
  });

  expect(seam.awaitEnergyDelivery).toHaveBeenCalled();
  expect(capturedSignal?.aborted).toBe(false);

  unmount();

  expect(capturedSignal?.aborted).toBe(true);
});

test.each([["paid"], ["pending"], ["unknown"]])(
  "submit failure the provider reports as %s -> DELIVERY_FAILED (never re-craft as unpaid)",
  async status => {
    const seam = makeSeam({
      submitEnergyRentPayment: jest.fn().mockRejectedValue(new Error("submit boom")),
      getEnergyRentStatus: jest.fn().mockResolvedValue(status),
    });
    mockGetSponsoredCoinApi.mockResolvedValue(seam);

    const { result } = renderHook(() => useSponsoredSendOrchestration(defaultParams));

    await act(async () => {
      await result.current.actions.craftRent(REVIEW_OFFER);
    });
    await act(async () => {
      await result.current.actions.startRentPayment("sig", "txA");
    });

    expect(result.current.state.phase).toBe(SPONSORED_PHASE.FAILED);
    expect(result.current.state.failureKind).toBe(SPONSORED_FAILURE_KIND.DELIVERY_FAILED);
  },
);

test("submit failure the provider reports delivered AND the chain confirms -> proceeds to TRANSFER", async () => {
  const seam = makeSeam({
    submitEnergyRentPayment: jest.fn().mockRejectedValue(new Error("submit boom")),
    getEnergyRentStatus: jest.fn().mockResolvedValue("delivered"),
    isEnergyDelivered: jest.fn().mockResolvedValue(true),
  });
  mockGetSponsoredCoinApi.mockResolvedValue(seam);

  const { result } = renderHook(() => useSponsoredSendOrchestration(defaultParams));

  await act(async () => {
    await result.current.actions.craftRent(REVIEW_OFFER);
  });
  await act(async () => {
    await result.current.actions.startRentPayment("sig", "txA");
  });

  expect(seam.isEnergyDelivered).toHaveBeenCalledWith({
    receiverAddress: "TReceiver",
    energyNeeded: 1_000n,
  });
  expect(result.current.state.phase).toBe(SPONSORED_PHASE.TRANSFER);
  expect(result.current.state.paymentTxId).toBe("txA");
});

test("submit failure the provider reports delivered but the chain does NOT confirm -> DELIVERY_FAILED, not TRANSFER", async () => {
  const seam = makeSeam({
    submitEnergyRentPayment: jest.fn().mockRejectedValue(new Error("submit boom")),
    getEnergyRentStatus: jest.fn().mockResolvedValue("delivered"),
    isEnergyDelivered: jest.fn().mockResolvedValue(false),
  });
  mockGetSponsoredCoinApi.mockResolvedValue(seam);

  const { result } = renderHook(() => useSponsoredSendOrchestration(defaultParams));

  await act(async () => {
    await result.current.actions.craftRent(REVIEW_OFFER);
  });
  await act(async () => {
    await result.current.actions.startRentPayment("sig", "txA");
  });

  expect(result.current.state.phase).toBe(SPONSORED_PHASE.FAILED);
  expect(result.current.state.failureKind).toBe(SPONSORED_FAILURE_KIND.DELIVERY_FAILED);
  expect(result.current.state.paymentTxId).toBe("txA");
});

test("submit failure, provider still reports paid but the chain confirms -> proceeds to TRANSFER", async () => {
  const seam = makeSeam({
    submitEnergyRentPayment: jest.fn().mockRejectedValue(new Error("submit boom")),
    getEnergyRentStatus: jest.fn().mockResolvedValue("paid"),
    isEnergyDelivered: jest.fn().mockResolvedValue(true),
  });
  mockGetSponsoredCoinApi.mockResolvedValue(seam);

  const { result } = renderHook(() => useSponsoredSendOrchestration(defaultParams));

  await act(async () => {
    await result.current.actions.craftRent(REVIEW_OFFER);
  });
  await act(async () => {
    await result.current.actions.startRentPayment("sig", "txA");
  });

  expect(seam.isEnergyDelivered).toHaveBeenCalledWith({
    receiverAddress: "TReceiver",
    energyNeeded: 1_000n,
  });
  expect(result.current.state.phase).toBe(SPONSORED_PHASE.TRANSFER);
  expect(result.current.state.paymentTxId).toBe("txA");
});

test("submit-path DELIVERY_FAILED carries the caller's paymentTxId for the support screen", async () => {
  const seam = makeSeam({
    submitEnergyRentPayment: jest.fn().mockRejectedValue(new Error("submit boom")),
    getEnergyRentStatus: jest.fn().mockResolvedValue("paid"),
  });
  mockGetSponsoredCoinApi.mockResolvedValue(seam);

  const { result } = renderHook(() => useSponsoredSendOrchestration(defaultParams));

  await act(async () => {
    await result.current.actions.craftRent(REVIEW_OFFER);
  });
  await act(async () => {
    await result.current.actions.startRentPayment("sig", "txA");
  });

  expect(result.current.state.failureKind).toBe(SPONSORED_FAILURE_KIND.DELIVERY_FAILED);
  expect(result.current.state.paymentTxId).toBe("txA");
});

test("submit failure whose reconciliation also fails -> DELIVERY_FAILED (avoid double charge)", async () => {
  const seam = makeSeam({
    submitEnergyRentPayment: jest.fn().mockRejectedValue(new Error("submit boom")),
    getEnergyRentStatus: jest.fn().mockRejectedValue(new Error("status boom")),
  });
  mockGetSponsoredCoinApi.mockResolvedValue(seam);

  const { result } = renderHook(() => useSponsoredSendOrchestration(defaultParams));

  await act(async () => {
    await result.current.actions.craftRent(REVIEW_OFFER);
  });
  await act(async () => {
    await result.current.actions.startRentPayment("sig", "txA");
  });

  expect(result.current.state.phase).toBe(SPONSORED_PHASE.FAILED);
  expect(result.current.state.failureKind).toBe(SPONSORED_FAILURE_KIND.DELIVERY_FAILED);
});

test("delivery timeout the chain then confirms delivered -> proceeds to TRANSFER (salvaged on-chain)", async () => {
  const timeoutError = Object.assign(new Error("timed out"), {
    paymentTxId: "tx-late",
  });
  const seam = makeSeam({
    awaitEnergyDelivery: jest.fn().mockRejectedValue(timeoutError),
    isEnergyDelivered: jest.fn().mockResolvedValue(true),
  });
  mockGetSponsoredCoinApi.mockResolvedValue(seam);

  const { result } = renderHook(() => useSponsoredSendOrchestration(defaultParams));

  await act(async () => {
    await result.current.actions.craftRent(REVIEW_OFFER);
  });
  await act(async () => {
    await result.current.actions.startRentPayment("sig", "txA");
  });

  expect(seam.isEnergyDelivered).toHaveBeenCalledWith({
    receiverAddress: "TReceiver",
    energyNeeded: 1_000n,
  });
  expect(seam.getEnergyRentStatus).not.toHaveBeenCalled();
  expect(result.current.state.phase).toBe(SPONSORED_PHASE.TRANSFER);
});

test("delivery timeout the chain does NOT confirm -> DELIVERY_FAILED (provider status can't salvage)", async () => {
  const timeoutError = Object.assign(new Error("timed out"), {
    paymentTxId: "tx-late",
  });
  const seam = makeSeam({
    awaitEnergyDelivery: jest.fn().mockRejectedValue(timeoutError),
    getEnergyRentStatus: jest.fn().mockResolvedValue("delivered"),
    isEnergyDelivered: jest.fn().mockResolvedValue(false),
  });
  mockGetSponsoredCoinApi.mockResolvedValue(seam);

  const { result } = renderHook(() => useSponsoredSendOrchestration(defaultParams));

  await act(async () => {
    await result.current.actions.craftRent(REVIEW_OFFER);
  });
  await act(async () => {
    await result.current.actions.startRentPayment("sig", "txA");
  });

  expect(result.current.state.phase).toBe(SPONSORED_PHASE.FAILED);
  expect(result.current.state.failureKind).toBe(SPONSORED_FAILURE_KIND.DELIVERY_FAILED);
  expect(result.current.state.paymentTxId).toBe("tx-late");
});

test("happy path: craft -> RENT_SIGNING, startRentPayment -> TRANSFER", async () => {
  const seam = makeSeam();
  mockGetSponsoredCoinApi.mockResolvedValue(seam);

  const { result } = renderHook(() => useSponsoredSendOrchestration(defaultParams));

  await act(async () => {
    await result.current.actions.craftRent(REVIEW_OFFER);
  });
  expect(result.current.state.phase).toBe(SPONSORED_PHASE.RENT_SIGNING);
  expect(result.current.state.order).toEqual(rentOrder());
  expect(result.current.state.rentPayment).toEqual(RENT_PAYMENT);
  expect(seam.rentPayment).toHaveBeenCalledWith(result.current.state.order, "tronify");

  await act(async () => {
    await result.current.actions.startRentPayment("sig", "txA");
  });

  expect(seam.submitEnergyRentPayment).toHaveBeenCalledWith({
    orderId: "o1",
    signedTransaction: { signed: true },
  });
  expect(seam.awaitEnergyDelivery).toHaveBeenCalledWith(
    { orderId: "o1", payerAddress: "TPayer" },
    { receiverAddress: "TReceiver", energyNeeded: 1_000n },
    expect.objectContaining({ paymentTxId: "txA" }),
  );
  expect(result.current.state.phase).toBe(SPONSORED_PHASE.TRANSFER);
});

test("a stale signature callback after the flow advanced past RENT_SIGNING does not re-broadcast TX-A", async () => {
  const seam = makeSeam();
  mockGetSponsoredCoinApi.mockResolvedValue(seam);

  const { result } = renderHook(() => useSponsoredSendOrchestration(defaultParams));

  await act(async () => {
    await result.current.actions.craftRent(REVIEW_OFFER);
  });
  await act(async () => {
    await result.current.actions.startRentPayment("sig", "txA");
  });

  expect(result.current.state.phase).toBe(SPONSORED_PHASE.TRANSFER);
  expect(seam.submitEnergyRentPayment).toHaveBeenCalledTimes(1);

  await act(async () => {
    await result.current.actions.startRentPayment("sig", "txA");
  });

  expect(seam.submitEnergyRentPayment).toHaveBeenCalledTimes(1);
  expect(result.current.state.phase).toBe(SPONSORED_PHASE.TRANSFER);
});

test("a RETAINED startRentPayment closure re-fired after the flow advanced does not re-broadcast TX-A", async () => {
  const seam = makeSeam();
  mockGetSponsoredCoinApi.mockResolvedValue(seam);

  const { result } = renderHook(() => useSponsoredSendOrchestration(defaultParams));

  await act(async () => {
    await result.current.actions.craftRent(REVIEW_OFFER);
  });
  expect(result.current.state.phase).toBe(SPONSORED_PHASE.RENT_SIGNING);

  const staleStart = result.current.actions.startRentPayment;
  await act(async () => {
    await staleStart("sig", "txA");
  });
  expect(result.current.state.phase).toBe(SPONSORED_PHASE.TRANSFER);
  expect(seam.submitEnergyRentPayment).toHaveBeenCalledTimes(1);

  await act(async () => {
    await staleStart("sig", "txA");
  });
  expect(seam.submitEnergyRentPayment).toHaveBeenCalledTimes(1);
  expect(result.current.state.phase).toBe(SPONSORED_PHASE.TRANSFER);
});

test("a signature for a reset-and-recrafted cycle's prior order is dropped, not signed against the new order", async () => {
  const seam = makeSeam({
    getEnergyRentSignaturePayload: jest
      .fn()
      .mockReturnValueOnce({ toSign: "0aA", paymentTxId: "txA" })
      .mockReturnValueOnce({ toSign: "0aB", paymentTxId: "txB" }),
  });
  mockGetSponsoredCoinApi.mockResolvedValue(seam);

  const { result } = renderHook(() => useSponsoredSendOrchestration(defaultParams));

  await act(async () => {
    await result.current.actions.craftRent(REVIEW_OFFER);
  });
  expect(result.current.state.paymentTxId).toBe("txA");

  act(() => {
    result.current.actions.reset();
  });
  await act(async () => {
    await result.current.actions.craftRent(REVIEW_OFFER);
  });
  expect(result.current.state.paymentTxId).toBe("txB");

  await act(async () => {
    await result.current.actions.startRentPayment("staleSigA", "txA");
  });
  expect(seam.submitEnergyRentPayment).not.toHaveBeenCalled();
  expect(result.current.state.phase).toBe(SPONSORED_PHASE.RENT_SIGNING);

  await act(async () => {
    await result.current.actions.startRentPayment("sigB", "txB");
  });
  expect(seam.submitEnergyRentPayment).toHaveBeenCalledTimes(1);
  expect(result.current.state.phase).toBe(SPONSORED_PHASE.TRANSFER);
});

test("awaitEnergyDelivery timeout -> FAILED / DELIVERY_FAILED, carries paymentTxId", async () => {
  const timeoutError = Object.assign(new Error("timed out"), {
    paymentTxId: "tx-123",
  });
  const seam = makeSeam({
    awaitEnergyDelivery: jest.fn().mockRejectedValue(timeoutError),
  });
  mockGetSponsoredCoinApi.mockResolvedValue(seam);

  const { result } = renderHook(() => useSponsoredSendOrchestration(defaultParams));

  await act(async () => {
    await result.current.actions.craftRent(REVIEW_OFFER);
  });
  await act(async () => {
    await result.current.actions.startRentPayment("sig", "txA");
  });

  expect(result.current.state.phase).toBe(SPONSORED_PHASE.FAILED);
  expect(result.current.state.failureKind).toBe(SPONSORED_FAILURE_KIND.DELIVERY_FAILED);
  expect(result.current.state.paymentTxId).toBe("tx-123");
  expect(log).toHaveBeenCalledWith("sponsored-send", "energy delivery failed", {
    error: timeoutError,
  });
});

test("awaitEnergyDelivery order failure -> FAILED / DELIVERY_FAILED (payment already sent)", async () => {
  const seam = makeSeam({
    awaitEnergyDelivery: jest.fn().mockRejectedValue(new Error("order failed")),
  });
  mockGetSponsoredCoinApi.mockResolvedValue(seam);

  const { result } = renderHook(() => useSponsoredSendOrchestration(defaultParams));

  await act(async () => {
    await result.current.actions.craftRent(REVIEW_OFFER);
  });
  await act(async () => {
    await result.current.actions.startRentPayment("sig", "txA");
  });

  expect(result.current.state.phase).toBe(SPONSORED_PHASE.FAILED);
  expect(result.current.state.failureKind).toBe(SPONSORED_FAILURE_KIND.DELIVERY_FAILED);
  expect(result.current.state.retryLockedUntil).toBe(RETRY_UNLOCKS_AT);
});

test("an order failure the chain then confirms delivered -> proceeds to TRANSFER", async () => {
  const seam = makeSeam({
    awaitEnergyDelivery: jest.fn().mockRejectedValue(new Error("order failed")),
    isEnergyDelivered: jest.fn().mockResolvedValue(true),
  });
  mockGetSponsoredCoinApi.mockResolvedValue(seam);

  const { result } = renderHook(() => useSponsoredSendOrchestration(defaultParams));

  await act(async () => {
    await result.current.actions.craftRent(REVIEW_OFFER);
  });
  await act(async () => {
    await result.current.actions.startRentPayment("sig", "txA");
  });

  expect(result.current.state.phase).toBe(SPONSORED_PHASE.TRANSFER);
});

test("a poll aborted by reset reports nothing and reads nothing more", async () => {
  const pollStarted = deferred<void>();
  const seam = makeSeam({
    awaitEnergyDelivery: jest.fn(
      (_ref, _target, opts: { signal: AbortSignal }) =>
        new Promise<void>((_resolve, reject) => {
          opts.signal.addEventListener("abort", () => reject(new Error("aborted")));
          pollStarted.resolve();
        }),
    ),
  });
  mockGetSponsoredCoinApi.mockResolvedValue(seam);

  const { result } = renderHook(() => useSponsoredSendOrchestration(defaultParams));
  await act(async () => {
    await result.current.actions.craftRent(REVIEW_OFFER);
  });
  let payPromise!: Promise<void>;
  await act(async () => {
    payPromise = result.current.actions.startRentPayment("sig", "txA");
    await pollStarted.promise;
  });

  await act(async () => {
    result.current.actions.reset();
    await payPromise;
  });

  expect(seam.isEnergyDelivered).not.toHaveBeenCalled();
  expect(log).not.toHaveBeenCalledWith(
    "sponsored-send",
    "energy delivery failed",
    expect.anything(),
  );
  expect(result.current.state.phase).toBe(SPONSORED_PHASE.IDLE);
});

test("onTransferError sets phase FAILED / failureKind TRANSFER", async () => {
  const seam = makeSeam();
  mockGetSponsoredCoinApi.mockResolvedValue(seam);

  const { result } = renderHook(() => useSponsoredSendOrchestration(defaultParams));

  await act(async () => {
    await result.current.actions.craftRent(REVIEW_OFFER);
  });
  await act(async () => {
    await result.current.actions.startRentPayment("sig", "txA");
  });
  expect(result.current.state.phase).toBe(SPONSORED_PHASE.TRANSFER);

  act(() => {
    result.current.actions.onTransferError(new Error("transfer boom"), "txA");
  });

  expect(result.current.state.phase).toBe(SPONSORED_PHASE.FAILED);
  expect(result.current.state.failureKind).toBe(SPONSORED_FAILURE_KIND.TRANSFER);
});

test("retry from DELIVERY_FAILED -> RENT_SIGNING once the payment expired; retry from TRANSFER -> TRANSFER (order retained)", async () => {
  const seamTimeout = makeSeam({
    awaitEnergyDelivery: jest.fn().mockRejectedValue(new Error("timed out")),
  });
  mockGetSponsoredCoinApi.mockResolvedValue(seamTimeout);

  const timeoutHook = renderHook(() => useSponsoredSendOrchestration(defaultParams));
  await act(async () => {
    await timeoutHook.result.current.actions.craftRent(REVIEW_OFFER);
  });
  await act(async () => {
    await timeoutHook.result.current.actions.startRentPayment("sig", "txA");
  });
  expect(timeoutHook.result.current.state.failureKind).toBe(SPONSORED_FAILURE_KIND.DELIVERY_FAILED);
  expect(timeoutHook.result.current.state.retryLockedUntil).toBe(RETRY_UNLOCKS_AT);

  act(() => withClockAt(RETRY_UNLOCKS_AT - 1, () => timeoutHook.result.current.actions.retry()));
  expect(timeoutHook.result.current.state.phase).toBe(SPONSORED_PHASE.FAILED);

  act(() => withClockAt(RETRY_UNLOCKS_AT, () => timeoutHook.result.current.actions.retry()));
  expect(timeoutHook.result.current.state.phase).toBe(SPONSORED_PHASE.RENT_SIGNING);
  expect(timeoutHook.result.current.state.retryLockedUntil).toBeNull();
  expect(timeoutHook.result.current.state.order).toBeNull();
  expect(timeoutHook.result.current.state.rentPayment).toBeNull();

  // --- separate hook instance for the TRANSFER-failure retry ---
  const seamTransfer = makeSeam();
  mockGetSponsoredCoinApi.mockResolvedValue(seamTransfer);

  const transferHook = renderHook(() => useSponsoredSendOrchestration(defaultParams));
  await act(async () => {
    await transferHook.result.current.actions.craftRent(REVIEW_OFFER);
  });
  await act(async () => {
    await transferHook.result.current.actions.startRentPayment("sig", "txA");
  });
  expect(transferHook.result.current.state.phase).toBe(SPONSORED_PHASE.TRANSFER);

  act(() => {
    transferHook.result.current.actions.onTransferError(new Error("transfer boom"), "txA");
  });
  expect(transferHook.result.current.state.failureKind).toBe(SPONSORED_FAILURE_KIND.TRANSFER);

  act(() => {
    transferHook.result.current.actions.retry();
  });
  expect(transferHook.result.current.state.phase).toBe(SPONSORED_PHASE.TRANSFER);
  expect(transferHook.result.current.state.order).not.toBeNull();
  expect(transferHook.result.current.state.rentPayment).toEqual(RENT_PAYMENT);
});

test("onTransferSuccess sets phase DONE", async () => {
  const seam = makeSeam();
  mockGetSponsoredCoinApi.mockResolvedValue(seam);

  const { result } = renderHook(() => useSponsoredSendOrchestration(defaultParams));

  await act(async () => {
    await result.current.actions.craftRent(REVIEW_OFFER);
  });
  await act(async () => {
    await result.current.actions.startRentPayment("sig", "txA");
  });
  expect(result.current.state.phase).toBe(SPONSORED_PHASE.TRANSFER);

  act(() => {
    result.current.actions.onTransferSuccess("txA");
  });

  expect(result.current.state.phase).toBe(SPONSORED_PHASE.DONE);
  expect(result.current.state.failureKind).toBeNull();
});

test("a stale transfer callback outside the TRANSFER phase is ignored (does not complete a reused flow)", async () => {
  const seam = makeSeam();
  mockGetSponsoredCoinApi.mockResolvedValue(seam);

  const { result } = renderHook(() => useSponsoredSendOrchestration(defaultParams));

  await act(async () => {
    await result.current.actions.craftRent(REVIEW_OFFER);
  });
  expect(result.current.state.phase).toBe(SPONSORED_PHASE.RENT_SIGNING);

  act(() => {
    result.current.actions.onTransferSuccess("txA");
  });
  expect(result.current.state.phase).toBe(SPONSORED_PHASE.RENT_SIGNING);

  act(() => {
    result.current.actions.onTransferError(new Error("stale tx-C failure"), "txA");
  });
  expect(result.current.state.phase).toBe(SPONSORED_PHASE.RENT_SIGNING);
});

test("a transfer outcome for a reset cycle's prior order is ignored once a new cycle reaches TRANSFER", async () => {
  const seam = makeSeam({
    getEnergyRentSignaturePayload: jest
      .fn()
      .mockReturnValueOnce({ toSign: "0aA", paymentTxId: "txA" })
      .mockReturnValueOnce({ toSign: "0aB", paymentTxId: "txB" }),
  });
  mockGetSponsoredCoinApi.mockResolvedValue(seam);

  const { result } = renderHook(() => useSponsoredSendOrchestration(defaultParams));

  await act(async () => {
    await result.current.actions.craftRent(REVIEW_OFFER);
  });
  act(() => {
    result.current.actions.reset();
  });
  await act(async () => {
    await result.current.actions.craftRent(REVIEW_OFFER);
  });
  await act(async () => {
    await result.current.actions.startRentPayment("sigB", "txB");
  });
  expect(result.current.state.phase).toBe(SPONSORED_PHASE.TRANSFER);

  act(() => {
    result.current.actions.onTransferError(new Error("stale tx-C failure"), "txA");
  });
  act(() => {
    result.current.actions.onTransferSuccess("txA");
  });
  expect(result.current.state.phase).toBe(SPONSORED_PHASE.TRANSFER);
  expect(result.current.state.failureKind).toBeNull();

  act(() => {
    result.current.actions.onTransferSuccess("txB");
  });
  expect(result.current.state.phase).toBe(SPONSORED_PHASE.DONE);
});

test("a callback bound to no payment id (null) never matches the current cycle", async () => {
  mockGetSponsoredCoinApi.mockResolvedValue(makeSeam());

  const { result } = renderHook(() => useSponsoredSendOrchestration(defaultParams));

  await act(async () => {
    await result.current.actions.craftRent(REVIEW_OFFER);
  });
  await act(async () => {
    await result.current.actions.startRentPayment("sig", "txA");
  });
  expect(result.current.state.phase).toBe(SPONSORED_PHASE.TRANSFER);

  act(() => {
    result.current.actions.onTransferSuccess(null);
  });
  expect(result.current.state.phase).toBe(SPONSORED_PHASE.TRANSFER);
});

test("awaitEnergyDelivery gets the craft-derived paymentTxId; a timeout's own id lands on state", async () => {
  const timeoutError = Object.assign(new Error("timed out"), {
    paymentTxId: "real-tx-A",
  });
  const seam = makeSeam({
    awaitEnergyDelivery: jest.fn().mockRejectedValue(timeoutError),
  });
  mockGetSponsoredCoinApi.mockResolvedValue(seam);

  const { result } = renderHook(() => useSponsoredSendOrchestration(defaultParams));

  await act(async () => {
    await result.current.actions.craftRent(REVIEW_OFFER);
  });
  await act(async () => {
    await result.current.actions.startRentPayment("sig", "txA");
  });

  expect(result.current.state.paymentTxId).toBe("real-tx-A");
  expect(seam.awaitEnergyDelivery).toHaveBeenCalledWith(
    { orderId: "o1", payerAddress: "TPayer" },
    { receiverAddress: "TReceiver", energyNeeded: 1_000n },
    expect.objectContaining({ paymentTxId: "txA" }),
  );
  expect(result.current.state.failureKind).toBe(SPONSORED_FAILURE_KIND.DELIVERY_FAILED);
});

test("a retried craft clears the prior cycle's paymentTxId", async () => {
  const timeoutError = Object.assign(new Error("timed out"), {
    paymentTxId: "stale-tx",
  });
  const seam = makeSeam({
    awaitEnergyDelivery: jest.fn().mockRejectedValue(timeoutError),
  });
  mockGetSponsoredCoinApi.mockResolvedValue(seam);

  const { result } = renderHook(() => useSponsoredSendOrchestration(defaultParams));

  await act(async () => {
    await result.current.actions.craftRent(REVIEW_OFFER);
  });
  await act(async () => {
    await result.current.actions.startRentPayment("sig", "txA");
  });
  expect(result.current.state.paymentTxId).toBe("stale-tx");

  act(() => withClockAt(RETRY_UNLOCKS_AT, () => result.current.actions.retry()));
  expect(result.current.state.phase).toBe(SPONSORED_PHASE.RENT_SIGNING);
  expect(result.current.state.paymentTxId).toBeNull();

  await act(async () => {
    await result.current.actions.craftRent(REVIEW_OFFER);
  });
  expect(result.current.state.paymentTxId).toBe("txA");
});

test("a getSeam rejection in craftRent lands in FAILED / RENT_PAYMENT, not an unhandled rejection", async () => {
  mockGetSponsoredCoinApi.mockRejectedValue(new Error("resolver down"));

  const { result } = renderHook(() => useSponsoredSendOrchestration(defaultParams));

  await act(async () => {
    await result.current.actions.craftRent(REVIEW_OFFER);
  });

  expect(result.current.state.phase).toBe(SPONSORED_PHASE.FAILED);
  expect(result.current.state.failureKind).toBe(SPONSORED_FAILURE_KIND.RENT_PAYMENT);
});

test("seam null -> craftRent fails the flow instead of silently no-op'ing", async () => {
  mockGetSponsoredCoinApi.mockResolvedValue(null);

  const { result } = renderHook(() => useSponsoredSendOrchestration(defaultParams));

  await act(async () => {
    await result.current.actions.craftRent(REVIEW_OFFER);
  });

  expect(result.current.state.phase).toBe(SPONSORED_PHASE.FAILED);
  expect(result.current.state.failureKind).toBe(SPONSORED_FAILURE_KIND.RENT_PAYMENT);
  expect(result.current.state.failureError?.name).toBe("SponsoredSendUnavailableError");
  expect(result.current.state.order).toBeNull();
});

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

test("a craft that resolves after reset() is dropped, not committed as a stale order", async () => {
  const craftGate = deferred<void>();
  const craftCalled = deferred<void>();
  const seam = makeSeam({
    craftEnergyRentTransaction: jest.fn().mockImplementation(() => {
      craftCalled.resolve();
      return craftGate.promise.then(() => rentOrder({ orderId: "stale" }));
    }),
  });
  mockGetSponsoredCoinApi.mockResolvedValue(seam);

  const { result } = renderHook(() => useSponsoredSendOrchestration(defaultParams));

  let craftPromise!: Promise<void>;
  await act(async () => {
    craftPromise = result.current.actions.craftRent(REVIEW_OFFER);
    await craftCalled.promise;
  });

  act(() => {
    result.current.actions.reset();
  });

  await act(async () => {
    craftGate.resolve();
    await craftPromise;
  });

  expect(result.current.state.phase).toBe(SPONSORED_PHASE.IDLE);
  expect(result.current.state.order).toBeNull();
});

const order = (id: string) => rentOrder({ orderId: `o${id}`, transaction: { id } });

test("overlapping craftRent calls: an older order resolving last doesn't replace the newer one", async () => {
  const olderGate = deferred<void>();
  const olderCalled = deferred<void>();
  const seam = makeSeam({
    craftEnergyRentTransaction: jest
      .fn()
      .mockImplementationOnce(() => {
        olderCalled.resolve();
        return olderGate.promise.then(() => order("A"));
      })
      .mockResolvedValueOnce(order("B")),
    getEnergyRentSignaturePayload: jest.fn((tx: { id: string }) => ({
      toSign: `0a${tx.id}`,
      paymentTxId: `tx${tx.id}`,
    })),
  });
  mockGetSponsoredCoinApi.mockResolvedValue(seam);

  const { result } = renderHook(() => useSponsoredSendOrchestration(defaultParams));

  let olderCraft!: Promise<void>;
  await act(async () => {
    olderCraft = result.current.actions.craftRent(REVIEW_OFFER);
    await olderCalled.promise;
  });
  await act(async () => {
    await result.current.actions.craftRent(REVIEW_OFFER);
  });
  await act(async () => {
    olderGate.resolve();
    await olderCraft;
  });

  expect(result.current.state.order?.orderId).toBe("oB");
  expect(result.current.state.paymentTxId).toBe("txB");
});

test("a delivery that resolves after reset() is dropped, not committed as DELIVERY_SUCCESS", async () => {
  const deliverGate = deferred<void>();
  const deliverCalled = deferred<void>();
  const seam = makeSeam({
    awaitEnergyDelivery: jest.fn().mockImplementation(() => {
      deliverCalled.resolve();
      return deliverGate.promise;
    }),
  });
  mockGetSponsoredCoinApi.mockResolvedValue(seam);

  const { result } = renderHook(() => useSponsoredSendOrchestration(defaultParams));

  await act(async () => {
    await result.current.actions.craftRent(REVIEW_OFFER);
  });
  expect(result.current.state.phase).toBe(SPONSORED_PHASE.RENT_SIGNING);

  let payPromise!: Promise<void>;
  await act(async () => {
    payPromise = result.current.actions.startRentPayment("sig", "txA");
    await deliverCalled.promise;
  });
  expect(result.current.state.phase).toBe(SPONSORED_PHASE.POLLING);

  act(() => {
    result.current.actions.reset();
  });

  await act(async () => {
    deliverGate.resolve();
    await payPromise;
  });

  expect(result.current.state.phase).toBe(SPONSORED_PHASE.IDLE);
});

const broadcastInfo = {
  paymentTxId: "txA",
  payerAddress: "TPayer",
  rentPayment: RENT_PAYMENT,
  orderId: "o1",
  receiverAddress: rentRequest.receiverAddress,
  energyNeeded: rentRequest.energy,
  paymentExpiresAt: PAYMENT_EXPIRES_AT,
  reportedFailed: false,
};

test("onRentPaymentBroadcast fires on the happy submit path with the payer, amount and order", async () => {
  const seam = makeSeam();
  mockGetSponsoredCoinApi.mockResolvedValue(seam);
  const onRentPaymentBroadcast = jest.fn();

  const { result } = renderHook(() =>
    useSponsoredSendOrchestration({ ...defaultParams, onRentPaymentBroadcast }),
  );

  await act(async () => {
    await result.current.actions.craftRent(REVIEW_OFFER);
  });
  await act(async () => {
    await result.current.actions.startRentPayment("sig", "txA");
  });

  expect(onRentPaymentBroadcast).toHaveBeenCalledTimes(1);
  expect(onRentPaymentBroadcast).toHaveBeenCalledWith(broadcastInfo);
});

test.each([["paid"], ["pending"], ["unknown"]])(
  "onRentPaymentBroadcast fires when a submit reject reconciles to DELIVERY_FAILED (%s)",
  async status => {
    const seam = makeSeam({
      submitEnergyRentPayment: jest.fn().mockRejectedValue(new Error("submit boom")),
      getEnergyRentStatus: jest.fn().mockResolvedValue(status),
    });
    mockGetSponsoredCoinApi.mockResolvedValue(seam);
    const onRentPaymentBroadcast = jest.fn();

    const { result } = renderHook(() =>
      useSponsoredSendOrchestration({ ...defaultParams, onRentPaymentBroadcast }),
    );
    await act(async () => {
      await result.current.actions.craftRent(REVIEW_OFFER);
    });
    await act(async () => {
      await result.current.actions.startRentPayment("sig", "txA");
    });

    expect(result.current.state.failureKind).toBe(SPONSORED_FAILURE_KIND.DELIVERY_FAILED);
    expect(onRentPaymentBroadcast).toHaveBeenCalledWith(broadcastInfo);
  },
);

test("onRentPaymentBroadcast fires when a submit reject reconciles to delivered", async () => {
  const seam = makeSeam({
    submitEnergyRentPayment: jest.fn().mockRejectedValue(new Error("submit boom")),
    getEnergyRentStatus: jest.fn().mockResolvedValue("delivered"),
    isEnergyDelivered: jest.fn().mockResolvedValue(true),
  });
  mockGetSponsoredCoinApi.mockResolvedValue(seam);
  const onRentPaymentBroadcast = jest.fn();

  const { result } = renderHook(() =>
    useSponsoredSendOrchestration({ ...defaultParams, onRentPaymentBroadcast }),
  );
  await act(async () => {
    await result.current.actions.craftRent(REVIEW_OFFER);
  });
  await act(async () => {
    await result.current.actions.startRentPayment("sig", "txA");
  });

  expect(result.current.state.phase).toBe(SPONSORED_PHASE.TRANSFER);
  expect(onRentPaymentBroadcast).toHaveBeenCalledWith(broadcastInfo);
});

test("onRentPaymentBroadcast marks a payment the provider reports failed, so its rent is released", async () => {
  const seam = makeSeam({
    submitEnergyRentPayment: jest.fn().mockRejectedValue(new Error("submit boom")),
    getEnergyRentStatus: jest.fn().mockResolvedValue("failed"),
  });
  mockGetSponsoredCoinApi.mockResolvedValue(seam);
  const onRentPaymentBroadcast = jest.fn();

  const { result } = renderHook(() =>
    useSponsoredSendOrchestration({ ...defaultParams, onRentPaymentBroadcast }),
  );
  await act(async () => {
    await result.current.actions.craftRent(REVIEW_OFFER);
  });
  await act(async () => {
    await result.current.actions.startRentPayment("sig", "txA");
  });

  expect(result.current.state.failureKind).toBe(SPONSORED_FAILURE_KIND.RENT_PAYMENT);
  expect(onRentPaymentBroadcast).toHaveBeenCalledTimes(1);
  expect(onRentPaymentBroadcast).toHaveBeenCalledWith({ ...broadcastInfo, reportedFailed: true });
});

describe("the rent reservation", () => {
  const payWith = async (
    seam: ReturnType<typeof makeSeam>,
    offer: ApprovedSponsoredOffer = REVIEW_OFFER,
  ) => {
    mockGetSponsoredCoinApi.mockResolvedValue(seam);
    const hook = renderHook(() =>
      useSponsoredSendOrchestration({ ...defaultParams, mainAccountId: "tron-1" }),
    );
    await act(async () => {
      await hook.result.current.actions.craftRent(offer);
    });
    await act(async () => {
      await hook.result.current.actions.startRentPayment("sig", "txA");
    });
    return hook;
  };

  it("is filed once, before the payment is submitted", async () => {
    const seam = makeSeam();

    await payWith(seam);

    expect(reserveRentPayment).toHaveBeenCalledTimes(1);
    expect(reserveRentPayment).toHaveBeenCalledWith({
      paymentTxId: "txA",
      payerAddress: "TPayer",
      rentPayment: RENT_PAYMENT,
      networkFee: 0n,
      reservationSequence: "1.5",
    });
    expect(reserveRentPayment.mock.invocationCallOrder[0]).toBeLessThan(
      seam.submitEnergyRentPayment.mock.invocationCallOrder[0],
    );
  });

  it("carries the network fee approved for the payment of a TRX rent", async () => {
    const rentPayment = { asset: TRX_FEE_ASSET, amount: 2_000_000n };
    const seam = makeSeam({ rentPayment: jest.fn().mockReturnValue(rentPayment) });

    await payWith(seam, { ...TRX_APPROVED_OFFER, transfer: REVIEW_OFFER.transfer });

    expect(reserveRentPayment).toHaveBeenCalledWith(
      expect.objectContaining({ rentPayment, networkFee: 268_000n }),
    );
  });

  it.each([
    [
      "the rent",
      () => getRentShortfall.mockReturnValue("feeToken"),
      {
        rentOrderRejection: { reason: "insufficientBalance" },
        failureError: { shortfall: "feeToken" },
      },
    ],
    [
      "the transfer",
      () => isAmountCovered.mockReturnValue(false),
      {
        rentOrderRejection: { reason: "insufficientBalance" },
        failureError: { name: "SponsoredAmountShortfallError" },
      },
    ],
  ])(
    "sends and holds nothing when the balance stops covering %s while the device signs",
    async (_label, spendElsewhere, failure) => {
      const seam = makeSeam();
      mockGetSponsoredCoinApi.mockResolvedValue(seam);
      const { result } = renderHook(() =>
        useSponsoredSendOrchestration({ ...defaultParams, mainAccountId: "tron-1" }),
      );
      await act(async () => {
        await result.current.actions.craftRent(REVIEW_OFFER);
      });
      expect(result.current.state.phase).toBe(SPONSORED_PHASE.RENT_SIGNING);

      spendElsewhere();
      await act(async () => {
        await result.current.actions.startRentPayment("sig", "txA");
      });

      expect(getRentShortfall).toHaveBeenLastCalledWith(RENT_PAYMENT, REVIEW_OFFER.networkFees);
      expect(reserveRentPayment).not.toHaveBeenCalled();
      expect(seam.submitEnergyRentPayment).not.toHaveBeenCalled();
      expect(getPendingRent("tron-1")).toBeNull();
      expect(result.current.state).toMatchObject({
        phase: SPONSORED_PHASE.FAILED,
        failureKind: SPONSORED_FAILURE_KIND.RENT_PAYMENT,
        retryLockedUntil: null,
        ...failure,
      });
    },
  );

  it("sends and holds nothing when it can't be filed, and leaves Retry open", async () => {
    const seam = makeSeam();
    reserveRentPayment.mockImplementation(() => {
      throw new Error("store down");
    });

    const { result } = await payWith(seam);

    expect(seam.submitEnergyRentPayment).not.toHaveBeenCalled();
    expect(getPendingRent("tron-1")).toBeNull();
    expect(result.current.state).toMatchObject({
      phase: SPONSORED_PHASE.FAILED,
      failureKind: SPONSORED_FAILURE_KIND.RENT_PAYMENT,
      retryLockedUntil: null,
    });
  });
});

test("should report a payment the provider reports failed when Send closed during the submit", async () => {
  const submitGate = deferred<void>();
  const submitCalled = deferred<void>();
  const seam = makeSeam({
    submitEnergyRentPayment: jest.fn().mockImplementation(() => {
      submitCalled.resolve();
      return submitGate.promise;
    }),
    getEnergyRentStatus: jest.fn().mockResolvedValue("failed"),
  });
  mockGetSponsoredCoinApi.mockResolvedValue(seam);
  const onRentPaymentBroadcast = jest.fn();

  const { result, unmount } = renderHook(() =>
    useSponsoredSendOrchestration({ ...defaultParams, onRentPaymentBroadcast }),
  );
  await act(async () => {
    await result.current.actions.craftRent(REVIEW_OFFER);
  });
  let payPromise!: Promise<void>;
  await act(async () => {
    payPromise = result.current.actions.startRentPayment("sig", "txA");
    await submitCalled.promise;
  });

  unmount();
  submitGate.reject(new Error("submit boom"));
  await payPromise;

  expect(onRentPaymentBroadcast).toHaveBeenCalledWith({ ...broadcastInfo, reportedFailed: true });
});

describe("a rent this account paid elsewhere that is still pending", () => {
  const MAIN_ACCOUNT_ID = "tron-1";
  const holdRent = (paymentTxId: string) =>
    recordPendingRent(
      {
        mainAccountId: MAIN_ACCOUNT_ID,
        orderId: "o-old",
        payerAddress: "TPayer",
        paymentTxId,
        receiverAddress: "TReceiver",
        energyNeeded: 1_000n,
      },
      PAYMENT_EXPIRES_AT,
    );
  const renderHeld = (onRentPaymentBroadcast = jest.fn()) =>
    renderHook(() =>
      useSponsoredSendOrchestration({
        ...defaultParams,
        mainAccountId: MAIN_ACCOUNT_ID,
        onRentPaymentBroadcast,
      }),
    );

  it("should refuse a new order when the pending rent is another Send's", async () => {
    const seam = makeSeam();
    mockGetSponsoredCoinApi.mockResolvedValue(seam);
    holdRent("txOld");
    const { result } = renderHeld();

    await act(async () => {
      await result.current.actions.craftRent(REVIEW_OFFER);
    });

    expect(seam.buildEnergyRentRequest).not.toHaveBeenCalled();
    expect(seam.craftEnergyRentTransaction).not.toHaveBeenCalled();
    expect(result.current.state.phase).toBe(SPONSORED_PHASE.FAILED);
    expect(result.current.state.failureError?.name).toBe("SponsoredRentPendingError");
  });

  it("should keep the reviewed offer, so Retry orders once the other Send's rent has landed", async () => {
    const seam = makeSeam();
    mockGetSponsoredCoinApi.mockResolvedValue(seam);
    holdRent("txOld");
    const { result } = renderHeld();
    act(() => result.current.actions.approveOffer(REVIEW_OFFER));
    await act(async () => {
      await result.current.actions.craftRent(result.current.state.reviewedOffer);
    });
    resetPendingRentsForTests();

    act(() => result.current.actions.retry());
    await act(async () => {
      await result.current.actions.craftRent(result.current.state.reviewedOffer);
    });

    expect(seam.craftEnergyRentTransaction).toHaveBeenCalledTimes(1);
    expect(result.current.state.phase).toBe(SPONSORED_PHASE.RENT_SIGNING);
    expect(result.current.state.boundOffer).toBe(REVIEW_OFFER);
  });

  it("should refuse the payment when the pending rent is recorded after the order", async () => {
    const seam = makeSeam();
    mockGetSponsoredCoinApi.mockResolvedValue(seam);
    const onRentPaymentBroadcast = jest.fn();
    const { result } = renderHeld(onRentPaymentBroadcast);
    await act(async () => {
      await result.current.actions.craftRent(REVIEW_OFFER);
    });
    holdRent("txOld");

    await act(async () => {
      await result.current.actions.startRentPayment("sig", "txA");
    });

    expect(seam.submitEnergyRentPayment).not.toHaveBeenCalled();
    expect(reserveRentPayment).not.toHaveBeenCalled();
    expect(onRentPaymentBroadcast).not.toHaveBeenCalled();
    expect(result.current.state.phase).toBe(SPONSORED_PHASE.FAILED);
    expect(result.current.state.failureError?.name).toBe("SponsoredRentPendingError");
    expect(result.current.state.retryLockedUntil).toBeNull();
  });

  it("should let Retry order again when the pending rent is this flow's own payment", async () => {
    const seam = makeSeam({
      submitEnergyRentPayment: jest.fn().mockRejectedValue(new Error("submit boom")),
      getEnergyRentStatus: jest.fn().mockResolvedValue("paid"),
    });
    mockGetSponsoredCoinApi.mockResolvedValue(seam);
    const { result } = renderHeld();
    await act(async () => {
      await result.current.actions.craftRent(REVIEW_OFFER);
    });
    await act(async () => {
      await result.current.actions.startRentPayment("sig", "txA");
    });
    expect(result.current.state.failureKind).toBe(SPONSORED_FAILURE_KIND.DELIVERY_FAILED);
    holdRent("txA");

    act(() => withClockAt(RETRY_UNLOCKS_AT, () => result.current.actions.retry()));
    await act(async () => {
      await result.current.actions.craftRent(REVIEW_OFFER);
    });

    expect(seam.craftEnergyRentTransaction).toHaveBeenCalledTimes(2);
    expect(result.current.state.phase).toBe(SPONSORED_PHASE.RENT_SIGNING);
  });

  it("should refuse a new order after a reset when this flow's earlier payment is pending", async () => {
    const seam = makeSeam();
    mockGetSponsoredCoinApi.mockResolvedValue(seam);
    const { result } = renderHeld();
    await act(async () => {
      await result.current.actions.craftRent(REVIEW_OFFER);
    });
    await act(async () => {
      await result.current.actions.startRentPayment("sig", "txA");
    });
    holdRent("txA");

    act(() => result.current.actions.reset());
    await act(async () => {
      await result.current.actions.craftRent(REVIEW_OFFER);
    });

    expect(seam.craftEnergyRentTransaction).toHaveBeenCalledTimes(1);
    expect(result.current.state.failureError?.name).toBe("SponsoredRentPendingError");
  });

  it("should refuse a reopened Send while the closed Send's payment is still being submitted", async () => {
    const submitGate = deferred<void>();
    const submitCalled = deferred<void>();
    const seam = makeSeam({
      submitEnergyRentPayment: jest.fn().mockImplementation(() => {
        submitCalled.resolve();
        return submitGate.promise;
      }),
    });
    mockGetSponsoredCoinApi.mockResolvedValue(seam);
    const closed = renderHeld();
    await act(async () => {
      await closed.result.current.actions.craftRent(REVIEW_OFFER);
    });
    let payPromise!: Promise<void>;
    await act(async () => {
      payPromise = closed.result.current.actions.startRentPayment("sig", "txA");
      await submitCalled.promise;
    });
    closed.unmount();

    const reopened = renderHeld();
    await act(async () => {
      await reopened.result.current.actions.craftRent(REVIEW_OFFER);
    });

    expect(seam.craftEnergyRentTransaction).toHaveBeenCalledTimes(1);
    expect(seam.submitEnergyRentPayment).toHaveBeenCalledTimes(1);
    expect(reopened.result.current.state.phase).toBe(SPONSORED_PHASE.FAILED);
    expect(reopened.result.current.state.failureError?.name).toBe("SponsoredRentPendingError");
    expect(getPendingRent(MAIN_ACCOUNT_ID)).toMatchObject({ paymentTxId: "txA", submitting: true });

    submitGate.resolve();
    await payPromise;

    expect(getPendingRent(MAIN_ACCOUNT_ID)).toMatchObject({
      paymentTxId: "txA",
      submitting: false,
    });
  });

  it("should let only one of two Sends pay when both submit at once", async () => {
    const seam = makeSeam({
      getEnergyRentSignaturePayload: jest
        .fn()
        .mockReturnValueOnce({ toSign: "0aA", paymentTxId: "txA" })
        .mockReturnValueOnce({ toSign: "0aB", paymentTxId: "txB" }),
    });
    mockGetSponsoredCoinApi.mockResolvedValue(seam);
    const first = renderHeld();
    const second = renderHeld();
    await act(async () => {
      await first.result.current.actions.craftRent(REVIEW_OFFER);
    });
    await act(async () => {
      await second.result.current.actions.craftRent(REVIEW_OFFER);
    });

    await act(async () => {
      await Promise.all([
        first.result.current.actions.startRentPayment("sigA", "txA"),
        second.result.current.actions.startRentPayment("sigB", "txB"),
      ]);
    });

    expect(seam.submitEnergyRentPayment).toHaveBeenCalledTimes(1);
    expect(first.result.current.state.phase).toBe(SPONSORED_PHASE.TRANSFER);
    expect(second.result.current.state.phase).toBe(SPONSORED_PHASE.FAILED);
    expect(second.result.current.state.failureError?.name).toBe("SponsoredRentPendingError");
    expect(second.result.current.state.retryLockedUntil).toBeNull();
    expect(getPendingRent(MAIN_ACCOUNT_ID)?.paymentTxId).toBe("txA");
  });

  it("should keep the hold when the provider reports the sent payment failed", async () => {
    const seam = makeSeam({
      submitEnergyRentPayment: jest.fn().mockRejectedValue(new Error("submit boom")),
      getEnergyRentStatus: jest.fn().mockResolvedValue("failed"),
    });
    mockGetSponsoredCoinApi.mockResolvedValue(seam);
    const { result } = renderHeld();
    await act(async () => {
      await result.current.actions.craftRent(REVIEW_OFFER);
    });

    await act(async () => {
      await result.current.actions.startRentPayment("sig", "txA");
    });

    expect(result.current.state.retryLockedUntil).toBe(RETRY_UNLOCKS_AT);
    expect(getPendingRent(MAIN_ACCOUNT_ID)).toMatchObject({
      paymentTxId: "txA",
      submitting: false,
    });
  });

  it("should take no hold when the payment is too close to its expiry to send", async () => {
    mockGetSponsoredCoinApi.mockResolvedValue(makeSeam());
    const { result } = renderHeld();
    await act(async () => {
      await result.current.actions.craftRent(REVIEW_OFFER);
    });

    const clock = jest
      .spyOn(Date, "now")
      .mockReturnValue(PAYMENT_EXPIRES_AT - PAYMENT_EXPIRY_MARGIN_MS);
    try {
      await act(async () => {
        await result.current.actions.startRentPayment("sig", "txA");
      });
    } finally {
      clock.mockRestore();
    }

    expect(result.current.state.failureError?.name).toBe("SponsoredPaymentExpiredError");
    expect(getPendingRent(MAIN_ACCOUNT_ID)).toBeNull();
  });

  it("should take no hold when a reset drops the payment before its submit", async () => {
    const seam = makeSeam();
    mockGetSponsoredCoinApi.mockResolvedValue(seam);
    const { result } = renderHeld();
    await act(async () => {
      await result.current.actions.craftRent(REVIEW_OFFER);
    });

    await act(async () => {
      const pending = result.current.actions.startRentPayment("sig", "txA");
      result.current.actions.reset();
      await pending;
    });

    expect(seam.submitEnergyRentPayment).not.toHaveBeenCalled();
    expect(getPendingRent(MAIN_ACCOUNT_ID)).toBeNull();
  });

  it("should take no hold when the signed payment can't be built", async () => {
    const seam = makeSeam({
      buildSignedEnergyRentTransaction: jest.fn(() => {
        throw new Error("bad signature");
      }),
    });
    mockGetSponsoredCoinApi.mockResolvedValue(seam);
    const { result } = renderHeld();
    await act(async () => {
      await result.current.actions.craftRent(REVIEW_OFFER);
    });

    await act(async () => {
      await result.current.actions.startRentPayment("sig", "txA");
    });

    expect(seam.submitEnergyRentPayment).not.toHaveBeenCalled();
    expect(result.current.state.retryLockedUntil).toBeNull();
    expect(getPendingRent(MAIN_ACCOUNT_ID)).toBeNull();
  });
});

test("onRentPaymentBroadcast still fires when reset() abandons the flow mid-submit", async () => {
  const submitGate = deferred<void>();
  const submitCalled = deferred<void>();
  const seam = makeSeam({
    submitEnergyRentPayment: jest.fn().mockImplementation(() => {
      submitCalled.resolve();
      return submitGate.promise;
    }),
  });
  mockGetSponsoredCoinApi.mockResolvedValue(seam);
  const onRentPaymentBroadcast = jest.fn();

  const { result } = renderHook(() =>
    useSponsoredSendOrchestration({ ...defaultParams, onRentPaymentBroadcast }),
  );
  await act(async () => {
    await result.current.actions.craftRent(REVIEW_OFFER);
  });

  let payPromise!: Promise<void>;
  await act(async () => {
    payPromise = result.current.actions.startRentPayment("sig", "txA");
    await submitCalled.promise;
  });

  act(() => {
    result.current.actions.reset();
  });

  await act(async () => {
    submitGate.resolve();
    await payPromise;
  });

  expect(result.current.state.phase).toBe(SPONSORED_PHASE.IDLE);
  expect(onRentPaymentBroadcast).toHaveBeenCalledWith(broadcastInfo);
});
