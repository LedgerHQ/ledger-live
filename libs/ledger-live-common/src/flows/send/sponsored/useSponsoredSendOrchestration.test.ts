/**
 * @jest-environment jsdom
 */
import { act, renderHook } from "@testing-library/react";
import type { Operation, SignedOperation } from "@ledgerhq/types-live";
import { log } from "@ledgerhq/logs";
import { getSponsoredCoinApi } from "../../../bridge/generic-coin-framework/sponsored";
import type {
  EnergyRentRequest,
  RentOrderRejection,
  RentPayment,
} from "../../../bridge/generic-coin-framework/sponsored";
import {
  PAYMENT_EXPIRY_MARGIN_MS,
  RENT_SAVE_TIMEOUT_MS,
  getRent,
  getRentHold,
  holdRent,
  resetRentsForTests,
  setSignedTransfer,
  settleRent,
} from "../../../bridge/generic-coin-framework/sponsoredRents";
import {
  SponsoredTransferBlockedError,
  SponsoredTransferUnresolvedError,
} from "../../../bridge/generic-coin-framework/sponsoredTransfer";
import { genAccount } from "../../../mock/account";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import {
  FAILED_UPLOAD_TIMEOUT_MS,
  RENT_DELIVERY_TIMEOUT_MS,
  RENT_POLL_INTERVAL_MS,
} from "./awaitRentedTransfer";
import {
  RENT,
  RENT_DELIVERED,
  RENT_PAID_ONLY,
  RENT_PAYMENT_FAILED,
  RENT_PAYMENT_UNKNOWN,
  RENT_TERMS,
} from "./fixtures/rent";
import { SPONSORED_FAILURE_KIND, SPONSORED_PHASE, type ApprovedSponsoredOffer } from "./types";
import { fakeRentStorage } from "./fixtures/rentStorage";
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
const TOP_UP = USDT_APPROVED_OFFER.topUp.total;

const PAYMENT_EXPIRES_AT = Date.now() + 6 * 60_000;
const MAIN_ACCOUNT_ID = "tron-1";

const rentOrder = (overrides: Record<string, unknown> = {}) => ({
  orderId: "o1",
  transaction: {},
  payCoinCode: "USDT",
  payCoinAmt: "3.2",
  delivery: { ...RENT_TERMS, paymentExpiresAt: PAYMENT_EXPIRES_AT },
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
  readRentDelivery: jest.fn().mockResolvedValue(RENT_DELIVERED),
  readRentSettlement: jest.fn().mockResolvedValue("open"),
  checkSponsoredTransfer: jest.fn().mockResolvedValue({ status: "ready", burn: 0n }),
  describeSentTransfer: jest.fn(),
  readSentTransfer: jest.fn(),
  isEnergyDelivered: jest.fn(),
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
const filePendingOperation = jest.fn();
const releasePendingOperation = jest.fn();
const mainAccount = genAccount("orchestration", {
  currency: getCryptoCurrencyById("tron"),
  operationsSize: 0,
});

const defaultParams = {
  network: "tron",
  kind: "local",
  intent: sendIntent,
  mainAccountId: MAIN_ACCOUNT_ID,
  getMainAccount: () => mainAccount,
  getRentShortfall,
  isAmountCovered,
  reserveRentPayment,
  filePendingOperation,
  releasePendingOperation,
};

beforeEach(() => {
  jest.clearAllMocks();
  reserveRentPayment.mockReset();
  getRentShortfall.mockReset().mockReturnValue(null);
  isAmountCovered.mockReset().mockReturnValue(true);
  resetRentsForTests();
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
    expect(result.current.state.failureError).toMatchObject({ shortfall: "native" });
  });

  test("orders nothing when the approved transfer itself doesn't fit", async () => {
    isAmountCovered.mockReturnValue(false);
    const seam = makeSeam();

    const result = await craft(seam);

    expect(isAmountCovered).toHaveBeenCalledWith(REVIEW_OFFER.transfer.amount);
    expect(seam.craftEnergyRentTransaction).not.toHaveBeenCalled();
    expect(result.current.state).toMatchObject({
      phase: SPONSORED_PHASE.FAILED,
      rentOrderRejection: null,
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

    expect(seam.buildEnergyRentRequest).toHaveBeenLastCalledWith(
      sendIntent,
      OFFERED,
      "tronify",
      TOP_UP,
    );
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

    expect(seam.buildEnergyRentRequest).toHaveBeenLastCalledWith(
      sendIntent,
      REVIEW_FEE,
      "tronify",
      TOP_UP,
    );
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

    expect(seam.buildEnergyRentRequest).toHaveBeenLastCalledWith(
      sendIntent,
      REVIEW_FEE,
      "tronify",
      TOP_UP,
    );
  });
});

test.each([
  ["a signable transaction", { transaction: null }],
  ["a payment expiry", { delivery: { ...RENT_TERMS, paymentExpiresAt: undefined } }],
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

  expect(seam.buildEnergyRentRequest).toHaveBeenCalledWith(
    sendIntent,
    REVIEW_FEE,
    "tronify",
    TOP_UP,
  );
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

  expect(seam.buildEnergyRentRequest).toHaveBeenLastCalledWith(
    sendIntent,
    REVIEW_FEE,
    "tronify",
    TOP_UP,
  );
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

  expect(seam.buildEnergyRentRequest).toHaveBeenLastCalledWith(
    sendIntent,
    4_000_000n,
    "tronify",
    TOP_UP,
  );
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

    expect(seam.buildEnergyRentRequest).toHaveBeenCalledWith(
      sendIntent,
      2_000_000n,
      "tronify-trx",
      TRX_OFFER.topUp.total,
    );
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

test("a payment signed too close to its expiry is never sent, and Retry stays open", async () => {
  const seam = makeSeam();
  mockGetSponsoredCoinApi.mockResolvedValue(seam);

  const { result } = renderHook(() => useSponsoredSendOrchestration(defaultParams));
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
  expect(reserveRentPayment).not.toHaveBeenCalled();
  expect(getRentHold(MAIN_ACCOUNT_ID)).toBeNull();
  expect(result.current.state.failureKind).toBe(SPONSORED_FAILURE_KIND.RENT_PAYMENT);
  expect(result.current.state.failureError?.name).toBe("SponsoredPaymentExpiredError");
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
  expect(seam.readRentDelivery).toHaveBeenCalledWith(
    {
      orderId: "o1",
      payerAddress: "TPayer",
      receiverAddress: "TReceiver",
      paymentTxId: "txA",
      terms: { ...RENT_TERMS, paymentExpiresAt: PAYMENT_EXPIRES_AT },
    },
    { claimedElsewhere: [] },
  );
  expect(seam.checkSponsoredTransfer).toHaveBeenCalledWith({
    sender: "TPayer",
    recipient: "TReceiver",
    tokenAddress: USDT_ASSET.assetReference,
    amount: 1_000_000n,
    approval: {
      payCoin: "USDT",
      rentApproved: REVIEW_FEE,
      rentPaid: RENT_PAYMENT.amount,
      networkFees: REVIEW_OFFER.networkFees,
      topUp: REVIEW_OFFER.topUp,
      payment: { blockHeight: 101, blockTime: 1_003_000, fee: 345_000n },
    },
    otherPending: [],
  });
  expect(result.current.state.energyDelivered).toBe(true);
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

describe("the rent reservation", () => {
  const payWith = async (
    seam: ReturnType<typeof makeSeam>,
    offer: ApprovedSponsoredOffer = REVIEW_OFFER,
  ) => {
    mockGetSponsoredCoinApi.mockResolvedValue(seam);
    const hook = renderHook(() => useSponsoredSendOrchestration(defaultParams));
    await act(async () => {
      await hook.result.current.actions.craftRent(offer);
    });
    await act(async () => {
      await hook.result.current.actions.startRentPayment("sig", "txA");
    });
    return hook;
  };

  it("is filed once, before the rent is saved and its payment submitted", async () => {
    const seam = makeSeam();
    const onSave = jest.fn();
    resetRentsForTests(fakeRentStorage(undefined, onSave));

    await payWith(seam);

    expect(reserveRentPayment).toHaveBeenCalledTimes(1);
    expect(reserveRentPayment).toHaveBeenCalledWith({
      paymentTxId: "txA",
      payerAddress: "TPayer",
      rentPayment: RENT_PAYMENT,
      networkFee: 0n,
      reservationSequence: "1.5",
    });
    const [reserved] = reserveRentPayment.mock.invocationCallOrder;
    const [saved] = onSave.mock.invocationCallOrder;
    const [submitted] = seam.submitEnergyRentPayment.mock.invocationCallOrder;
    expect(reserved).toBeLessThan(saved);
    expect(saved).toBeLessThan(submitted);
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
      { rentOrderRejection: null, failureError: { name: "SponsoredAmountShortfallError" } },
    ],
  ])(
    "sends and holds nothing when the balance stops covering %s while the device signs",
    async (_label, spendElsewhere, failure) => {
      const seam = makeSeam();
      mockGetSponsoredCoinApi.mockResolvedValue(seam);
      const { result } = renderHook(() => useSponsoredSendOrchestration(defaultParams));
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
      expect(getRentHold(MAIN_ACCOUNT_ID)).toBeNull();
      expect(result.current.state).toMatchObject({
        phase: SPONSORED_PHASE.FAILED,
        failureKind: SPONSORED_FAILURE_KIND.RENT_PAYMENT,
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
    expect(getRentHold(MAIN_ACCOUNT_ID)).toBeNull();
    expect(result.current.state).toMatchObject({
      phase: SPONSORED_PHASE.FAILED,
      failureKind: SPONSORED_FAILURE_KIND.RENT_PAYMENT,
    });
  });
});

describe("a rent this account paid elsewhere that is still pending", () => {
  const holdOtherRent = () =>
    holdRent({
      mainAccountId: MAIN_ACCOUNT_ID,
      rent: { ...RENT, orderId: "o-old", paymentTxId: "txOld" },
      transfer: null,
    });
  const renderHeld = () => renderHook(() => useSponsoredSendOrchestration(defaultParams));

  it("should refuse a new order when the pending rent is another Send's", async () => {
    const seam = makeSeam();
    mockGetSponsoredCoinApi.mockResolvedValue(seam);
    holdOtherRent();
    const { result } = renderHeld();

    await act(async () => {
      await result.current.actions.craftRent(REVIEW_OFFER);
    });

    expect(seam.buildEnergyRentRequest).not.toHaveBeenCalled();
    expect(seam.craftEnergyRentTransaction).not.toHaveBeenCalled();
    expect(result.current.state.phase).toBe(SPONSORED_PHASE.FAILED);
    expect(result.current.state.failureError?.name).toBe("SponsoredRentPendingError");
  });

  it("should keep the reviewed offer, so Retry orders once the other Send's rent is settled", async () => {
    const seam = makeSeam();
    mockGetSponsoredCoinApi.mockResolvedValue(seam);
    holdOtherRent();
    const { result } = renderHeld();
    act(() => result.current.actions.approveOffer(REVIEW_OFFER));
    await act(async () => {
      await result.current.actions.craftRent(result.current.state.reviewedOffer);
    });
    settleRent("txOld");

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
    const { result } = renderHeld();
    await act(async () => {
      await result.current.actions.craftRent(REVIEW_OFFER);
    });
    holdOtherRent();

    await act(async () => {
      await result.current.actions.startRentPayment("sig", "txA");
    });

    expect(seam.submitEnergyRentPayment).not.toHaveBeenCalled();
    expect(reserveRentPayment).not.toHaveBeenCalled();
    expect(result.current.state.phase).toBe(SPONSORED_PHASE.FAILED);
    expect(result.current.state.failureError?.name).toBe("SponsoredRentPendingError");
  });

  it("should refuse the payment when another rent was paid and settled since the order", async () => {
    const seam = makeSeam();
    mockGetSponsoredCoinApi.mockResolvedValue(seam);
    const { result } = renderHeld();
    await act(async () => {
      await result.current.actions.craftRent(REVIEW_OFFER);
    });
    holdOtherRent();
    settleRent("txOld");

    await act(async () => {
      await result.current.actions.startRentPayment("sig", "txA");
    });

    expect(seam.submitEnergyRentPayment).not.toHaveBeenCalled();
    expect(reserveRentPayment).not.toHaveBeenCalled();
    expect(result.current.state.failureError?.name).toBe("SponsoredRentOrderOutdatedError");

    act(() => result.current.actions.retry());
    await act(async () => {
      await result.current.actions.craftRent(null);
    });
    await act(async () => {
      await result.current.actions.startRentPayment("sig", "txA");
    });

    expect(seam.submitEnergyRentPayment).toHaveBeenCalledTimes(1);
  });

  it("should refuse a rent paid while its order is being made, even once settled", async () => {
    const orderGate = deferred<ReturnType<typeof rentOrder>>();
    const seam = makeSeam({
      craftEnergyRentTransaction: jest.fn().mockReturnValue(orderGate.promise),
    });
    mockGetSponsoredCoinApi.mockResolvedValue(seam);
    const { result } = renderHeld();
    let craft!: Promise<void>;
    act(() => {
      craft = result.current.actions.craftRent(REVIEW_OFFER);
    });
    holdOtherRent();
    settleRent("txOld");
    await act(async () => {
      orderGate.resolve(rentOrder());
      await craft;
    });

    await act(async () => {
      await result.current.actions.startRentPayment("sig", "txA");
    });

    expect(seam.submitEnergyRentPayment).not.toHaveBeenCalled();
    expect(result.current.state.failureError?.name).toBe("SponsoredRentOrderOutdatedError");
  });

  it("should refuse a new order while the rents of an earlier run aren't loaded", async () => {
    resetRentsForTests(null);
    const seam = makeSeam();
    mockGetSponsoredCoinApi.mockResolvedValue(seam);
    const { result } = renderHeld();

    await act(async () => {
      await result.current.actions.craftRent(REVIEW_OFFER);
    });

    expect(seam.buildEnergyRentRequest).not.toHaveBeenCalled();
    expect(result.current.state.failureError?.name).toBe("SponsoredRentPendingError");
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
    expect(getRent("txA")).toMatchObject({ submitting: true, settled: false });

    submitGate.resolve();
    await payPromise;

    expect(getRent("txA")).toMatchObject({ submitting: false, settled: false });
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
    expect(getRentHold(MAIN_ACCOUNT_ID)?.rent.paymentTxId).toBe("txA");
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
    expect(getRentHold(MAIN_ACCOUNT_ID)).toBeNull();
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
    expect(getRentHold(MAIN_ACCOUNT_ID)).toBeNull();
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
    expect(getRentHold(MAIN_ACCOUNT_ID)).toBeNull();
  });
});

describe("saving the hold before the payment is sent", () => {
  const readyToPay = async (seam: ReturnType<typeof makeSeam>) => {
    mockGetSponsoredCoinApi.mockResolvedValue(seam);
    const hook = renderHook(() => useSponsoredSendOrchestration(defaultParams));
    await act(async () => {
      await hook.result.current.actions.craftRent(REVIEW_OFFER);
    });
    return hook;
  };
  const expectNothingLeft = (seam: ReturnType<typeof makeSeam>) => {
    expect(seam.submitEnergyRentPayment).not.toHaveBeenCalled();
    expect(getRent("txA")).toBeNull();
    expect(releasePendingOperation).toHaveBeenCalledWith("txA");
  };

  it("sends the payment only once its hold is on disk", async () => {
    const disk = fakeRentStorage();
    resetRentsForTests(disk);
    let savedAtSubmit: unknown;
    const seam = makeSeam({
      submitEnergyRentPayment: jest.fn(async () => {
        savedAtSubmit = disk.saved();
      }),
    });
    const { result } = await readyToPay(seam);

    await act(async () => {
      await result.current.actions.startRentPayment("sig", "txA");
    });

    expect(savedAtSubmit).toMatchObject([{ mainAccountId: MAIN_ACCOUNT_ID, paymentTxId: "txA" }]);
    expect(releasePendingOperation).not.toHaveBeenCalled();
  });

  it("sends nothing when the hold can't be saved, and Retry orders again", async () => {
    const onSave = jest.fn().mockRejectedValueOnce(new Error("disk full"));
    resetRentsForTests(fakeRentStorage(undefined, onSave));
    const seam = makeSeam();
    const { result } = await readyToPay(seam);

    await act(async () => {
      await result.current.actions.startRentPayment("sig", "txA");
    });

    expectNothingLeft(seam);
    expect(result.current.state).toMatchObject({
      phase: SPONSORED_PHASE.FAILED,
      failureKind: SPONSORED_FAILURE_KIND.RENT_PAYMENT,
      failureError: { message: "disk full" },
    });

    act(() => result.current.actions.retry());
    await act(async () => {
      await result.current.actions.craftRent(null);
    });
    await act(async () => {
      await result.current.actions.startRentPayment("sig", "txA");
    });

    expect(seam.submitEnergyRentPayment).toHaveBeenCalledTimes(1);
  });

  it("sends nothing when the save takes too long", async () => {
    resetRentsForTests(fakeRentStorage(undefined, () => new Promise(() => {})));
    const seam = makeSeam();
    const { result } = await readyToPay(seam);

    jest.useFakeTimers();
    try {
      await act(async () => {
        const paying = result.current.actions.startRentPayment("sig", "txA");
        await jest.advanceTimersByTimeAsync(RENT_SAVE_TIMEOUT_MS);
        await paying;
      });
    } finally {
      jest.useRealTimers();
    }

    expectNothingLeft(seam);
    expect(result.current.state.failureKind).toBe(SPONSORED_FAILURE_KIND.RENT_PAYMENT);
  });

  it.each(["reset", "unmount"])("sends nothing after a %s during the save", async how => {
    const saveGate = deferred<void>();
    resetRentsForTests(fakeRentStorage(undefined, () => saveGate.promise));
    const seam = makeSeam();
    const { result, unmount } = await readyToPay(seam);

    await act(async () => {
      const paying = result.current.actions.startRentPayment("sig", "txA");
      await Promise.resolve();
      if (how === "reset") result.current.actions.reset();
      else unmount();
      saveGate.resolve();
      await paying;
    });

    expectNothingLeft(seam);
    if (how === "reset") expect(result.current.state.phase).toBe(SPONSORED_PHASE.IDLE);
  });

  it("never sends once Send was closed, at whatever step after the save that happens", async () => {
    const outcomes = new Set<string>();
    for (let steps = 0; steps < 25; steps++) {
      let closed = false;
      let close = () => {};
      let closing: Promise<void> | undefined;
      const closeLater = async () => {
        for (let step = 0; step < steps; step++) await Promise.resolve();
        closed = true;
        close();
      };
      resetRentsForTests(
        fakeRentStorage(undefined, () => {
          closing = closeLater();
        }),
      );
      let closedWhenSent: boolean | null = null;
      const seam = makeSeam({
        submitEnergyRentPayment: jest.fn(async () => {
          closedWhenSent = closed;
        }),
      });
      const { result } = await readyToPay(seam);
      close = () => result.current.actions.reset();

      await act(async () => {
        await result.current.actions.startRentPayment("sig", "txA");
        await closing;
      });

      expect(closedWhenSent).not.toBe(true);
      outcomes.add(closedWhenSent === null ? "not sent" : "sent before");
    }
    expect([...outcomes].sort()).toEqual(["not sent", "sent before"]);
  });

  it("sends nothing when the payment got too close to its expiry during the save", async () => {
    let clock: jest.SpyInstance | undefined;
    resetRentsForTests(
      fakeRentStorage(undefined, () => {
        clock = jest
          .spyOn(Date, "now")
          .mockReturnValue(PAYMENT_EXPIRES_AT - PAYMENT_EXPIRY_MARGIN_MS);
      }),
    );
    const seam = makeSeam();
    const { result } = await readyToPay(seam);

    try {
      await act(async () => {
        await result.current.actions.startRentPayment("sig", "txA");
      });
    } finally {
      clock?.mockRestore();
    }

    expectNothingLeft(seam);
    expect(result.current.state.failureError?.name).toBe("SponsoredPaymentExpiredError");
  });

  it("keeps the hold another submit of the same payment took", async () => {
    const seam = makeSeam();
    const { result } = await readyToPay(seam);
    holdRent({
      mainAccountId: MAIN_ACCOUNT_ID,
      rent: { ...RENT, paymentTxId: "txA" },
      transfer: null,
    });

    await act(async () => {
      await result.current.actions.startRentPayment("sig", "txA");
    });

    expect(result.current.state.failureError?.name).toBe("SponsoredRentPendingError");
    expect(getRentHold(MAIN_ACCOUNT_ID)?.rent.paymentTxId).toBe("txA");
    expect(releasePendingOperation).not.toHaveBeenCalled();
  });

  it("refuses a second flow's payment during the first one's save", async () => {
    const saveGate = deferred<void>();
    resetRentsForTests(fakeRentStorage(undefined, () => saveGate.promise));
    const seam = makeSeam({
      getEnergyRentSignaturePayload: jest
        .fn()
        .mockReturnValueOnce({ toSign: "0aA", paymentTxId: "txA" })
        .mockReturnValueOnce({ toSign: "0aB", paymentTxId: "txB" }),
    });
    const first = await readyToPay(seam);
    const second = await readyToPay(seam);

    await act(async () => {
      const paying = first.result.current.actions.startRentPayment("sigA", "txA");
      await second.result.current.actions.startRentPayment("sigB", "txB");
      saveGate.resolve();
      await paying;
    });

    expect(second.result.current.state.failureError?.name).toBe("SponsoredRentPendingError");
    expect(seam.submitEnergyRentPayment).toHaveBeenCalledTimes(1);
    expect(getRentHold(MAIN_ACCOUNT_ID)?.rent.paymentTxId).toBe("txA");
  });
});

describe("after the payment was sent", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  const advance = (ms: number) => act(() => jest.advanceTimersByTimeAsync(ms));

  /** Signs the payment and leaves the flow waiting for its delivery. */
  const pay = async (overrides: Record<string, unknown> = {}) => {
    const seam = makeSeam({
      craftEnergyRentTransaction: jest
        .fn()
        .mockResolvedValue(
          rentOrder({ delivery: { ...RENT_TERMS, paymentExpiresAt: Date.now() + 360_000 } }),
        ),
      ...overrides,
    });
    mockGetSponsoredCoinApi.mockResolvedValue(seam);
    const hook = renderHook(() => useSponsoredSendOrchestration(defaultParams));
    await act(async () => {
      await hook.result.current.actions.craftRent(REVIEW_OFFER);
    });
    act(() => {
      void hook.result.current.actions.startRentPayment("sig", "txA");
    });
    await advance(0);
    return { ...hook, seam };
  };
  const retry = async ({ result }: Pick<Awaited<ReturnType<typeof pay>>, "result">) => {
    act(() => result.current.actions.retry());
    await advance(0);
  };

  it("waits for its own delivery, whatever energy the account has", async () => {
    const readRentDelivery = jest.fn().mockResolvedValue(RENT_PAID_ONLY);
    const { result, seam } = await pay({
      readRentDelivery,
      isEnergyDelivered: jest.fn().mockResolvedValue(true),
    });
    expect(result.current.state.phase).toBe(SPONSORED_PHASE.POLLING);
    expect(seam.checkSponsoredTransfer).not.toHaveBeenCalled();

    readRentDelivery.mockResolvedValue(RENT_DELIVERED);
    await advance(RENT_POLL_INTERVAL_MS);

    expect(result.current.state.phase).toBe(SPONSORED_PHASE.TRANSFER);
  });

  it("keeps waiting when a read fails", async () => {
    const { result } = await pay({
      readRentDelivery: jest
        .fn()
        .mockRejectedValueOnce(new Error("node down"))
        .mockResolvedValue(RENT_DELIVERED),
    });
    expect(result.current.state.phase).toBe(SPONSORED_PHASE.POLLING);

    await advance(RENT_POLL_INTERVAL_MS);

    expect(result.current.state.phase).toBe(SPONSORED_PHASE.TRANSFER);
  });

  it.each([
    ["PAYMENT_UNCONFIRMED", "isn't seen", RENT_PAYMENT_UNKNOWN, "SponsoredPaymentUnconfirmedError"],
    ["DELIVERY_FAILED", "brings no energy", RENT_PAID_ONLY, "SponsoredDeliveryTimeoutError"],
  ])("fails as %s when the payment %s in time", async (kind, _case, delivery, errorName) => {
    const { result } = await pay({ readRentDelivery: jest.fn().mockResolvedValue(delivery) });

    await advance(RENT_DELIVERY_TIMEOUT_MS - 1);
    expect(result.current.state.phase).toBe(SPONSORED_PHASE.POLLING);
    await advance(RENT_POLL_INTERVAL_MS);

    expect(result.current.state).toMatchObject({
      phase: SPONSORED_PHASE.FAILED,
      failureKind: kind,
      paymentTxId: "txA",
      energyDelivered: false,
    });
    expect(result.current.state.failureError?.name).toBe(errorName);
    expect(getRentHold(MAIN_ACCOUNT_ID)?.rent.paymentTxId).toBe("txA");
    expect(releasePendingOperation).not.toHaveBeenCalled();
  });

  it("gives up sooner on a payment whose upload failed, and says why", async () => {
    const uploadError = new Error("upload boom");
    const { result } = await pay({
      submitEnergyRentPayment: jest.fn().mockRejectedValue(uploadError),
      readRentDelivery: jest.fn().mockResolvedValue(RENT_PAYMENT_UNKNOWN),
    });
    expect(result.current.state.phase).toBe(SPONSORED_PHASE.POLLING);

    await advance(FAILED_UPLOAD_TIMEOUT_MS + RENT_POLL_INTERVAL_MS);

    expect(result.current.state.failureKind).toBe(SPONSORED_FAILURE_KIND.PAYMENT_UNCONFIRMED);
    expect(result.current.state.failureError).toBe(uploadError);
    expect(getRentHold(MAIN_ACCOUNT_ID)?.rent.paymentTxId).toBe("txA");
  });

  it("goes on to the transfer when a payment whose upload failed landed all the same", async () => {
    const { result } = await pay({
      submitEnergyRentPayment: jest.fn().mockRejectedValue(new Error("upload boom")),
    });

    expect(result.current.state.phase).toBe(SPONSORED_PHASE.TRANSFER);
  });

  it("waits for the energy as long as usual once a payment whose upload failed is seen", async () => {
    const { result } = await pay({
      submitEnergyRentPayment: jest.fn().mockRejectedValue(new Error("upload boom")),
      readRentDelivery: jest.fn().mockResolvedValue(RENT_PAID_ONLY),
    });

    await advance(FAILED_UPLOAD_TIMEOUT_MS + RENT_POLL_INTERVAL_MS);
    expect(result.current.state.phase).toBe(SPONSORED_PHASE.POLLING);
    await advance(RENT_DELIVERY_TIMEOUT_MS - FAILED_UPLOAD_TIMEOUT_MS);

    expect(result.current.state.failureKind).toBe(SPONSORED_FAILURE_KIND.DELIVERY_FAILED);
  });

  it("frees the rent and the account when the payment failed on-chain, and Retry starts over", async () => {
    const { result, seam, ...hook } = await pay({
      readRentDelivery: jest.fn().mockResolvedValue(RENT_PAYMENT_FAILED),
    });

    expect(result.current.state.failureKind).toBe(SPONSORED_FAILURE_KIND.PAYMENT_FAILED);
    expect(releasePendingOperation).toHaveBeenCalledWith("txA");
    expect(getRentHold(MAIN_ACCOUNT_ID)).toBeNull();

    await retry({ result, ...hook });

    expect(result.current.state).toMatchObject({ phase: SPONSORED_PHASE.IDLE, order: null });
    expect(seam.craftEnergyRentTransaction).toHaveBeenCalledTimes(1);
  });

  it("blocks a transfer that still can't go through as approved, then signs it once it can", async () => {
    const checkSponsoredTransfer = jest
      .fn()
      .mockResolvedValue({ status: "blocked", reason: "trx" });
    const { result, seam, ...hook } = await pay({ checkSponsoredTransfer });

    await advance(RENT_DELIVERY_TIMEOUT_MS + RENT_POLL_INTERVAL_MS);
    expect(result.current.state).toMatchObject({
      failureKind: SPONSORED_FAILURE_KIND.TRANSFER_BLOCKED,
      transferBlock: "trx",
      energyDelivered: true,
    });

    checkSponsoredTransfer.mockResolvedValue({ status: "ready", burn: 0n });
    await retry({ result, ...hook });

    expect(result.current.state.phase).toBe(SPONSORED_PHASE.TRANSFER);
    expect(result.current.state.transferBlock).toBeNull();
    expect(seam.submitEnergyRentPayment).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["an unconfirmed payment", RENT_PAYMENT_UNKNOWN],
    ["a missing delivery", RENT_PAID_ONLY],
  ])(
    "Retry after %s checks the same order again, and never pays twice",
    async (_case, delivery) => {
      const readRentDelivery = jest.fn().mockResolvedValue(delivery);
      const { result, seam, ...hook } = await pay({ readRentDelivery });
      await advance(RENT_DELIVERY_TIMEOUT_MS + RENT_POLL_INTERVAL_MS);

      await retry({ result, ...hook });
      expect(result.current.state.phase).toBe(SPONSORED_PHASE.POLLING);
      expect(result.current.state.order?.orderId).toBe("o1");
      readRentDelivery.mockResolvedValue(RENT_DELIVERED);
      await advance(RENT_POLL_INTERVAL_MS);

      expect(result.current.state.phase).toBe(SPONSORED_PHASE.TRANSFER);
      expect(seam.craftEnergyRentTransaction).toHaveBeenCalledTimes(1);
      expect(seam.submitEnergyRentPayment).toHaveBeenCalledTimes(1);
    },
  );

  it("checks once at a time when Retry is pressed twice", async () => {
    const readRentDelivery = jest.fn().mockResolvedValue(RENT_PAID_ONLY);
    const { result } = await pay({ readRentDelivery });
    await advance(RENT_DELIVERY_TIMEOUT_MS + RENT_POLL_INTERVAL_MS);
    readRentDelivery.mockClear();

    act(() => {
      result.current.actions.retry();
      result.current.actions.retry();
    });
    await advance(0);

    expect(readRentDelivery).toHaveBeenCalledTimes(1);
  });

  it.each(["reset", "unmount"])("stops reading after a %s, and keeps the hold", async how => {
    const { result, seam, unmount } = await pay({
      readRentDelivery: jest.fn().mockResolvedValue(RENT_PAID_ONLY),
    });
    seam.readRentDelivery.mockClear();

    act(() => (how === "reset" ? result.current.actions.reset() : unmount()));
    await advance(RENT_DELIVERY_TIMEOUT_MS * 2);

    expect(seam.readRentDelivery).not.toHaveBeenCalled();
    if (how === "reset") expect(result.current.state.phase).toBe(SPONSORED_PHASE.IDLE);
    expect(getRentHold(MAIN_ACCOUNT_ID)?.rent.paymentTxId).toBe("txA");
  });

  it("can pay again after a reset while the dropped flow's last read is still out", async () => {
    const lateRead = deferred<typeof RENT_DELIVERED>();
    const { result, seam } = await pay({
      readRentDelivery: jest
        .fn()
        .mockReturnValueOnce(lateRead.promise)
        .mockResolvedValue(RENT_DELIVERED),
      getEnergyRentSignaturePayload: jest
        .fn()
        .mockReturnValueOnce({ toSign: "0aA", paymentTxId: "txA" })
        .mockReturnValue({ toSign: "0aB", paymentTxId: "txB" }),
    });
    act(() => result.current.actions.reset());
    act(() => settleRent("txA"));
    await act(async () => {
      await result.current.actions.craftRent(REVIEW_OFFER);
    });
    act(() => {
      void result.current.actions.startRentPayment("sigB", "txB");
    });
    seam.readRentDelivery.mockResolvedValue({ ...RENT_DELIVERED, delegationIds: ["delegation-2"] });
    await advance(RENT_POLL_INTERVAL_MS);

    expect(seam.submitEnergyRentPayment).toHaveBeenCalledTimes(2);
    expect(result.current.state).toMatchObject({
      phase: SPONSORED_PHASE.TRANSFER,
      paymentTxId: "txB",
    });
  });

  describe("the transfer", () => {
    const signedOperation = {
      operation: { id: "op-c", hash: "" },
      signature: "signed-c",
    } as unknown as SignedOperation;
    const unresolved = { txId: "txC", signedOperation, sent: null };

    it("may be signed again after a failure that sent nothing", async () => {
      const { result, seam, ...hook } = await pay();
      act(() => result.current.actions.onTransferError(new Error("refused on device"), "txA"));
      expect(result.current.state.failureKind).toBe(SPONSORED_FAILURE_KIND.TRANSFER);

      await retry({ result, ...hook });

      expect(result.current.state.phase).toBe(SPONSORED_PHASE.TRANSFER);
      expect(result.current.state.unresolvedTransfer).toBeNull();
      expect(result.current.state.rentPayment).toEqual(RENT_PAYMENT);
      expect(seam.submitEnergyRentPayment).toHaveBeenCalledTimes(1);
    });

    it("is blocked when the last check before signing refuses it, and Retry checks again", async () => {
      const { result, seam, ...hook } = await pay();
      act(() =>
        result.current.actions.onTransferError(new SponsoredTransferBlockedError("fee"), "txA"),
      );
      expect(result.current.state).toMatchObject({
        failureKind: SPONSORED_FAILURE_KIND.TRANSFER_BLOCKED,
        transferBlock: "fee",
      });
      seam.checkSponsoredTransfer.mockClear();

      await retry({ result, ...hook });

      expect(seam.checkSponsoredTransfer).toHaveBeenCalledTimes(1);
      expect(result.current.state.phase).toBe(SPONSORED_PHASE.TRANSFER);
    });

    it("hands the sent transfer back on Retry while its outcome is unknown", async () => {
      const { result, ...hook } = await pay();
      setSignedTransfer("txA", unresolved);
      act(() => result.current.actions.onTransferError(new Error("no answer"), "txA"));
      expect(result.current.state.failureKind).toBe(SPONSORED_FAILURE_KIND.TRANSFER_UNCONFIRMED);

      await retry({ result, ...hook });

      expect(result.current.state).toMatchObject({
        phase: SPONSORED_PHASE.TRANSFER,
        unresolvedTransfer: unresolved,
      });

      act(() => result.current.actions.onTransferSuccess("txA"));
      expect(result.current.state).toMatchObject({
        phase: SPONSORED_PHASE.DONE,
        unresolvedTransfer: null,
      });
    });

    const givenSignedTransfer = (seam: ReturnType<typeof makeSeam>) =>
      seam.describeSentTransfer.mockReturnValue({
        txId: "txC",
        rawDataHex: "0c",
        expiresAt: Date.now() + 600_000,
      });

    it.each(["reset", "unmount"] as const)(
      "is never broadcast when the flow ends with %s during the last check",
      async how => {
        const { result, seam, unmount } = await pay();
        givenSignedTransfer(seam);
        const lastCheck = deferred<{ status: "ready"; burn: bigint }>();
        seam.checkSponsoredTransfer.mockReturnValue(lastCheck.promise);
        const broadcast = jest.fn();
        const sending = result.current.actions.sendTransfer(signedOperation, "txA", broadcast);
        await advance(0);

        act(() => (how === "reset" ? result.current.actions.reset() : unmount()));
        lastCheck.resolve({ status: "ready", burn: 0n });

        await expect(sending).rejects.toMatchObject({ name: "SponsoredSendClosedError" });
        expect(broadcast).not.toHaveBeenCalled();
        expect(getRent("txA")?.signedTransfer).toBeNull();
      },
    );

    it("succeeds on Check again when it went through after the flow called it unconfirmed", async () => {
      const { result, seam, ...hook } = await pay();
      givenSignedTransfer(seam);
      const lastCheck = deferred<{ status: "ready"; burn: bigint }>();
      seam.checkSponsoredTransfer.mockReturnValueOnce(lastCheck.promise);
      const sent = { id: "op-sent" } as Operation;
      const broadcast = jest.fn().mockResolvedValue(sent);
      const sending = result.current.actions.sendTransfer(signedOperation, "txA", broadcast);
      await advance(0);
      act(() =>
        result.current.actions.onTransferError(new SponsoredTransferUnresolvedError(), "txA"),
      );
      expect(result.current.state.failureKind).toBe(SPONSORED_FAILURE_KIND.TRANSFER_UNCONFIRMED);
      lastCheck.resolve({ status: "ready", burn: 0n });
      await sending;

      await retry({ result, ...hook });
      const { signedOperation: kept } = result.current.state.unresolvedTransfer!;

      await expect(result.current.actions.sendTransfer(kept, "txA", broadcast)).resolves.toBe(sent);
      expect(broadcast).toHaveBeenCalledTimes(1);
    });

    it("is broadcast through the flow's rent, never without one", async () => {
      const { result, seam } = await pay();
      givenSignedTransfer(seam);
      const sent = { id: "op-sent" } as Operation;
      const broadcast = jest.fn().mockResolvedValue(sent);

      await expect(
        result.current.actions.sendTransfer(signedOperation, null, broadcast),
      ).rejects.toThrow("unavailable");
      expect(broadcast).not.toHaveBeenCalled();
      await expect(
        result.current.actions.sendTransfer(signedOperation, "txA", broadcast),
      ).resolves.toBe(sent);
    });
  });
});
