import React, { type ReactNode } from "react";
import BigNumber from "bignumber.js";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type {
  RentPayment,
  SponsoredFeeAsset,
  SponsoredFeeQuote,
} from "@ledgerhq/live-common/bridge/generic-coin-framework/sponsored";
import type {
  SponsoredFeeQuoteResult,
  SponsoredOffer,
} from "@ledgerhq/live-common/flows/send/sponsored/useSponsoredFeeQuote";
import type { Account } from "@ledgerhq/types-live";
import { SEND_FLOW_STEP, type SendFlowStep } from "@ledgerhq/live-common/flows/send/types";
import {
  TRON_USDT_FEE_ASSET,
  createMockAccount,
  createMockTronUsdtAccount,
} from "../../screens/Recipient/__integrations__/__fixtures__/accounts";
import {
  getPendingNativeSpent,
  getPendingTokenSpent,
} from "@ledgerhq/live-common/bridge/generic-coin-framework/utils";
import type {
  RentReservation,
  useSponsoredSendOrchestration,
} from "@ledgerhq/live-common/flows/send/sponsored/useSponsoredSendOrchestration";
import { track } from "@shared/analytics";
import { act, renderHook, waitFor, withFlagOverrides } from "tests/testSetup";
import { SponsoredSendProvider, useSponsoredSend } from "../SponsoredSendContext";

const USDT_ACCOUNT = createMockTronUsdtAccount({ parentId: "acc_tron" });
const FUNDED_USDT_ACCOUNT = createMockTronUsdtAccount({
  parentId: "acc_tron",
  balance: new BigNumber(10_000_000),
  spendableBalance: new BigNumber(10_000_000),
});
const mockAccount = {
  id: "acc_tron",
  type: "Account",
  currency: getCryptoCurrencyById("tron"),
  balance: new BigNumber(100_000_000),
  spendableBalance: new BigNumber(100_000_000),
  pendingOperations: [],
  subAccounts: [USDT_ACCOUNT],
};
const SMALL_SEND = { family: "tron", amount: new BigNumber(1) };
let mockTransaction: Record<string, unknown> = SMALL_SEND;
let mockEstimatedFees: BigNumber | undefined;
let mockSendAccount: unknown = mockAccount;
let mockParentAccount: unknown = null;

const mockSponsoredState = {
  phase: "IDLE",
  order: null,
  paymentTxId: null,
  failureKind: null,
  failureError: null,
};
const mockActions = {
  craftRent: jest.fn(),
  startRentPayment: jest.fn(),
  onTransferSuccess: jest.fn(),
  onTransferError: jest.fn(),
  retry: jest.fn(),
  reset: jest.fn(),
};

const mockUseSponsoredSendOrchestration = jest.fn((..._args: unknown[]) => ({
  state: mockSponsoredState,
  actions: mockActions,
}));

jest.mock("@ledgerhq/live-common/flows/send/sponsored/useSponsoredSendOrchestration", () => ({
  useSponsoredSendOrchestration: (...args: unknown[]) => mockUseSponsoredSendOrchestration(...args),
}));

const SENT_TRANSFER = {
  sender: "TSender",
  recipient: "TRecipient",
  asset: { type: "trc20", assetReference: "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t" },
  amount: 1_000_000n,
};
const mockBuildIntent = jest.fn((..._args: unknown[]) => Promise.resolve(SENT_TRANSFER as unknown));
jest.mock("@ledgerhq/live-common/bridge/generic-coin-framework/buildIntent", () => ({
  buildGenericTransactionIntent: (...args: unknown[]) => mockBuildIntent(...args),
}));

const mockPendingRentDelivery = { rentArriving: false, deliveredAt: null as number | null };
jest.mock("@ledgerhq/live-common/flows/send/sponsored/usePendingRentDelivery", () => ({
  usePendingRentDelivery: () => mockPendingRentDelivery,
}));

const mockSeam = {
  feeOptionId: "sponsored-fixture",
  providerName: "Provider",
  providerTermsUrl: "https://provider.example/terms",
  waivesErrorKeys: ["gasLimit"],
  waivesWarningKeys: ["amount"],
  reservationDedupKey: jest.fn(),
  checkEligibility: jest.fn().mockResolvedValue("allowed"),
  paysFeeIn: jest.fn().mockReturnValue(true),
};
const mockGetSponsoredCoinApi = jest.fn((..._args: unknown[]) =>
  Promise.resolve(mockSeam as unknown),
);
jest.mock("@ledgerhq/live-common/bridge/generic-coin-framework/sponsored", () => ({
  getSponsoredCoinApi: (...args: unknown[]) => mockGetSponsoredCoinApi(...args),
}));

const flagOn = withFlagOverrides({ gasSponsorship: { enabled: true } });

const TRX_FEE_ASSET: SponsoredFeeAsset = {
  type: "native",
  unit: getCryptoCurrencyById("tron").units[0],
};

const USDT_QUOTE: SponsoredFeeQuote = {
  feeAsset: TRON_USDT_FEE_ASSET,
  value: 3_200_000n,
  originalValue: 6_430_000n,
  networkFees: { rentPayment: 0n, transfer: 0n },
  topUp: { total: 0n, forPayment: 0n },
};
const TRX_QUOTE: SponsoredFeeQuote = {
  feeAsset: TRX_FEE_ASSET,
  value: 2_000_000n,
  originalValue: 6_430_000n,
  networkFees: { rentPayment: 268_000n, transfer: 132_000n },
  topUp: { total: 0n, forPayment: 0n },
};

function offer(
  id: string,
  feeAsset: SponsoredFeeAsset,
  quote: SponsoredFeeQuote,
  overrides: Partial<SponsoredOffer> = {},
): SponsoredOffer {
  return {
    id,
    feeAsset,
    quote,
    quotedAt: Date.now(),
    state: "live",
    feeTokenAccount: feeAsset.type === "native" ? null : FUNDED_USDT_ACCOUNT,
    ...overrides,
  };
}
const usdtOffer = (overrides: Partial<SponsoredOffer> = {}) =>
  offer("tronify", TRON_USDT_FEE_ASSET, USDT_QUOTE, overrides);
const trxOffer = (overrides: Partial<SponsoredOffer> = {}) =>
  offer("tronify-trx", TRX_FEE_ASSET, TRX_QUOTE, overrides);

const NO_FIAT: SponsoredFeeQuoteResult["valueInFiat"] = () => null;
/** 1 USDT = 100 cents; 1 TRX = 25 cents. */
const WITH_FIAT: SponsoredFeeQuoteResult["valueInFiat"] = (asset, amount) =>
  new BigNumber(amount.toString()).div(asset.type === "native" ? 40_000 : 10_000);

const mockUseSponsoredFeeResult = {
  available: false,
  offers: [] as SponsoredOffer[],
  loading: false,
  valueInFiat: NO_FIAT,
};
const offering = (offers: SponsoredOffer[]) => {
  mockUseSponsoredFeeResult.offers = offers;
  mockUseSponsoredFeeResult.available = offers.some(({ state }) => state !== "withdrawn");
};
const mockUseSponsoredFeeQuote = jest.fn((..._args: unknown[]) => mockUseSponsoredFeeResult);
jest.mock("@ledgerhq/live-common/flows/send/sponsored/useSponsoredFeeQuote", () => ({
  ...jest.requireActual("@ledgerhq/live-common/flows/send/sponsored/useSponsoredFeeQuote"),
  useSponsoredFeeQuote: (...args: unknown[]) => mockUseSponsoredFeeQuote(...args),
}));

const mockUpdateAccountWithUpdater = jest.fn((..._args: unknown[]) => ({
  type: "TEST_UPDATE_ACCOUNT",
}));
jest.mock("~/renderer/actions/accounts", () => ({
  ...jest.requireActual("~/renderer/actions/accounts"),
  updateAccountWithUpdater: (...args: unknown[]) => mockUpdateAccountWithUpdater(...args),
}));

const mockUseSponsoredSendFunnelTracking = jest.fn();
jest.mock("@ledgerhq/live-common/flows/send/sponsored/useSponsoredSendFunnelTracking", () => ({
  useSponsoredSendFunnelTracking: (...args: unknown[]) =>
    mockUseSponsoredSendFunnelTracking(...args),
}));
jest.mock("../SendFlowTrackingContext", () => ({
  useSendFlowTracking: () => ({ flowSessionId: "session-1" }),
}));
jest.mock("../../hooks/useSendFlowTrackingProperties", () => ({
  useSendFlowTrackingProperties: () => ({ flow: "send" }),
}));

let mockCurrentStep: SendFlowStep = SEND_FLOW_STEP.AMOUNT;
jest.mock("LLD/features/FlowWizard/FlowWizardContext", () => ({
  useFlowWizard: () => ({ currentStep: mockCurrentStep }),
}));

const mockUpdateTransaction = jest.fn();
jest.mock("../SendFlowContext", () => ({
  useSendFlowData: jest.fn(() => ({
    state: {
      account: { account: mockSendAccount, parentAccount: mockParentAccount },
      transaction: {
        transaction: mockTransaction,
        status: mockEstimatedFees ? { estimatedFees: mockEstimatedFees } : undefined,
      },
    },
  })),
  useSendFlowActions: jest.fn(() => ({
    transaction: { updateTransaction: mockUpdateTransaction },
  })),
}));

function wrapper({ children }: Readonly<{ children: ReactNode }>) {
  return <SponsoredSendProvider>{children}</SponsoredSendProvider>;
}

describe("SponsoredSendContext", () => {
  beforeEach(() => {
    mockUseSponsoredSendOrchestration.mockClear();
    mockGetSponsoredCoinApi.mockClear();
    mockUseSponsoredFeeQuote.mockClear();
    mockUpdateTransaction.mockClear();
    mockActions.reset.mockClear();
    offering([]);
    mockUseSponsoredFeeResult.valueInFiat = NO_FIAT;
    mockBuildIntent.mockClear();
    mockEstimatedFees = undefined;
    mockPendingRentDelivery.rentArriving = false;
    mockPendingRentDelivery.deliveredAt = null;
    mockSponsoredState.phase = "IDLE";
    mockTransaction = SMALL_SEND;
    mockSendAccount = mockAccount;
    mockParentAccount = null;
    mockCurrentStep = SEND_FLOW_STEP.AMOUNT;
  });

  it("exposes useSponsoredFeeQuote's result (available/offers/quote/savingsFiatFormatted)", () => {
    const { result } = renderHook(() => useSponsoredSend(), { wrapper, initialState: flagOn });

    expect(result.current.available).toBe(false);
    expect(result.current.offers).toEqual([]);
    expect(result.current.committedOffer).toBeNull();
    expect(result.current.approvedOffer).toBeNull();
    expect(result.current.quote).toBeNull();
    expect(result.current.sponsoredFeeAmounts).toBeNull();
    expect(result.current.savingsFiatFormatted).toBeNull();
    expect(mockUseSponsoredFeeQuote).toHaveBeenCalledWith(
      expect.objectContaining({ mainAccount: mockAccount }),
    );
  });

  it("tracks the sponsored send funnel with the send flow's properties, the option and who picked it", async () => {
    offering([usdtOffer(), trxOffer()]);
    const { result } = renderHook(() => useSponsoredSend(), { wrapper, initialState: flagOn });
    await act(async () => {});

    expect(mockUseSponsoredSendFunnelTracking).toHaveBeenLastCalledWith({
      state: mockSponsoredState,
      provider: "sponsored-fixture",
      feeOption: "tronify-trx",
      feeOptionOrigin: "default",
      fiatCurrency: expect.objectContaining({ ticker: "USD" }),
      flowSessionId: "session-1",
      properties: { flow: "send" },
      track,
    });

    await act(async () => {
      result.current.selectOption("tronify");
    });

    expect(mockUseSponsoredSendFunnelTracking).toHaveBeenLastCalledWith(
      expect.objectContaining({
        provider: "sponsored-fixture",
        feeOption: "tronify",
        feeOptionOrigin: "user",
      }),
    );
  });

  it.each<[string, SendFlowStep, string]>([
    ["on the rent signature", SEND_FLOW_STEP.SPONSORED_RENT_SIGNATURE, "IDLE"],
    ["on the transfer signature", SEND_FLOW_STEP.SIGNATURE, "IDLE"],
    ["while the fee options are open", SEND_FLOW_STEP.FEE_PAYMENT, "IDLE"],
    ["once a rent is under way", SEND_FLOW_STEP.AMOUNT, "FAILED"],
  ])("doesn't move the pre-selection %s", async (_, step, phase) => {
    mockCurrentStep = step;
    mockSponsoredState.phase = phase;
    offering([usdtOffer(), trxOffer()]);

    const { result } = renderHook(() => useSponsoredSend(), { wrapper, initialState: flagOn });
    await act(async () => {});

    expect(result.current.selectedFeeOptionId).toBe("standard");
  });

  it.each([
    ["IDLE", true],
    ["RENT_SIGNING", false],
    ["FAILED", false],
  ])("refreshes the quote in phase %s: %s", (phase, refresh) => {
    mockSponsoredState.phase = phase;
    renderHook(() => useSponsoredSend(), { wrapper, initialState: flagOn });

    expect(mockUseSponsoredFeeQuote).toHaveBeenLastCalledWith(expect.objectContaining({ refresh }));
  });

  async function renderAndSelect(id: string) {
    const hook = renderHook(() => useSponsoredSend(), { wrapper, initialState: flagOn });
    await act(async () => {});
    await act(async () => {
      hook.result.current.selectOption(id);
    });
    return hook;
  }

  it("prices the committed fee in the fee asset's unit and the standard fee in the account's", async () => {
    offering([usdtOffer(), trxOffer()]);
    const { result } = await renderAndSelect("tronify");

    expect(result.current.sponsoredFeeAmounts).toEqual({
      sponsored: { value: "3.2\u00a0USDT", secondaryValue: null, originalValue: null },
      standard: { value: "6.43\u00a0TRX", secondaryValue: null },
    });
    expect(result.current.quote).toBe(USDT_QUOTE);
    expect(result.current.feeCurrencyTicker).toBe("USDT");
  });

  it("describes the TRX offer once it is the one committed", async () => {
    offering([usdtOffer(), trxOffer()]);
    const { result } = await renderAndSelect("tronify-trx");

    expect(result.current.committedOffer?.id).toBe("tronify-trx");
    expect(result.current.quote).toBe(TRX_QUOTE);
    expect(result.current.feeCurrencyTicker).toBe("TRX");
    expect(result.current.feeTokenAccount).toBeNull();
    expect(result.current.sponsoredFeeAmounts?.sponsored.value).toBe("2.4\u00a0TRX");
  });

  it("leads each fee with its own fiat value once both rates exist", async () => {
    offering([usdtOffer()]);
    mockUseSponsoredFeeResult.valueInFiat = WITH_FIAT;
    const { result } = await renderAndSelect("tronify");

    const amounts = result.current.sponsoredFeeAmounts;
    expect(amounts?.sponsored.secondaryValue).toBe("3.2\u00a0USDT");
    expect(amounts?.standard.secondaryValue).toBe("6.43\u00a0TRX");
    expect(amounts?.sponsored.value).toMatch(/3[.,]20/);
    expect(amounts?.standard.value).toMatch(/1[.,]60/);
  });

  it("passes through the sub-account the committed fee is paid from", async () => {
    const usdtAccount = createMockTronUsdtAccount({ parentId: "acc_tron" });
    offering([usdtOffer({ feeTokenAccount: usdtAccount })]);
    const { result } = await renderAndSelect("tronify");

    expect(result.current.feeTokenAccount).toBe(usdtAccount);
  });

  it("waives the native fee for the committed option, also while its quote reloads", async () => {
    offering([usdtOffer(), trxOffer()]);
    const { result, rerender } = await renderAndSelect("tronify");
    expect(result.current.waivesNativeFee).toBe(true);

    offering([usdtOffer({ state: "loading", quote: null, quotedAt: null }), trxOffer()]);
    await act(async () => {
      rerender();
    });
    expect(result.current.waivesNativeFee).toBe(true);

    await act(async () => {
      result.current.selectStandard();
    });
    expect(result.current.waivesNativeFee).toBe(false);
  });

  it("describes no committed fee while Regular is picked", async () => {
    offering([usdtOffer(), trxOffer()]);
    const { result } = await renderAndSelect("standard");

    expect(result.current.available).toBe(true);
    expect(result.current.offers).toHaveLength(2);
    expect(result.current.quote).toBeNull();
    expect(result.current.feeCurrencyTicker).toBe("");
    expect(result.current.sponsoredFeeAmounts).toBeNull();
  });

  it("defaults selectedFeeOptionId to standard and passes the orchestration state through", () => {
    const { result } = renderHook(() => useSponsoredSend(), { wrapper, initialState: flagOn });

    expect(result.current.selectedFeeOptionId).toBe("standard");
    expect(result.current.state).toBe(mockSponsoredState);
  });

  it("exposes the resolved seam's identity and hands the seam to useSponsoredFeeQuote", async () => {
    const { result } = renderHook(() => useSponsoredSend(), { wrapper, initialState: flagOn });
    await act(async () => {});

    expect(mockGetSponsoredCoinApi).toHaveBeenCalledWith("tron", "local");
    expect(result.current.providerName).toBe("Provider");
    expect(result.current.providerTermsUrl).toBe("https://provider.example/terms");
    expect(result.current.waivesErrorKeys).toEqual(["gasLimit"]);
    expect(result.current.waivesWarningKeys).toEqual(["amount"]);
    expect(mockUseSponsoredFeeQuote).toHaveBeenLastCalledWith(
      expect.objectContaining({ seam: mockSeam }),
    );
  });

  it("hands the session's eligibility to useSponsoredFeeQuote", async () => {
    renderHook(() => useSponsoredSend(), { wrapper, initialState: flagOn });
    expect(mockUseSponsoredFeeQuote).toHaveBeenLastCalledWith(
      expect.objectContaining({ eligibility: "pending" }),
    );

    await waitFor(() =>
      expect(mockUseSponsoredFeeQuote).toHaveBeenLastCalledWith(
        expect.objectContaining({ eligibility: "allowed" }),
      ),
    );
  });

  it("exposes the verdict, pending only while a loaded seam has not answered", async () => {
    let answer!: (verdict: "allowed") => void;
    mockSeam.checkEligibility.mockReturnValueOnce(new Promise(resolve => (answer = resolve)));
    const { result } = renderHook(() => useSponsoredSend(), { wrapper, initialState: flagOn });
    // No seam yet: nothing is being checked.
    expect(result.current.eligibilityPending).toBe(false);

    await act(async () => {});
    expect(mockUseSponsoredFeeQuote).toHaveBeenLastCalledWith(
      expect.objectContaining({ eligibility: "pending" }),
    );
    expect(result.current.eligibilityPending).toBe(true);
    expect(result.current.sponsorshipAllowed).toBe(false);

    await act(async () => answer("allowed"));
    expect(mockUseSponsoredFeeQuote).toHaveBeenLastCalledWith(
      expect.objectContaining({ eligibility: "allowed" }),
    );
    expect(result.current.eligibilityPending).toBe(false);
    expect(result.current.sponsorshipAllowed).toBe(true);
  });

  it("keeps the check pending while a rent is arriving", async () => {
    mockSeam.checkEligibility.mockReturnValueOnce(new Promise(() => {}));
    mockPendingRentDelivery.rentArriving = true;
    const { result } = renderHook(() => useSponsoredSend(), { wrapper, initialState: flagOn });

    await act(async () => {});

    expect(result.current.eligibilityPending).toBe(true);
  });

  it("is neither pending nor blocked, and asks nothing, when the sent asset is not one the provider takes", async () => {
    mockSeam.checkEligibility.mockClear();
    mockSeam.paysFeeIn.mockReturnValue(false);
    try {
      const { result } = renderHook(() => useSponsoredSend(), { wrapper, initialState: flagOn });

      await act(async () => {});

      expect(mockUseSponsoredFeeQuote).toHaveBeenLastCalledWith(
        expect.objectContaining({ eligibility: "notApplicable" }),
      );
      expect(result.current.eligibilityPending).toBe(false);
      expect(result.current.sponsorshipAllowed).toBe(false);
      expect(mockSeam.checkEligibility).not.toHaveBeenCalled();
    } finally {
      mockSeam.paysFeeIn.mockReturnValue(true);
    }
  });

  it("exposes blocked when the provider refuses or the check fails", async () => {
    mockSeam.checkEligibility.mockRejectedValueOnce(new Error("timeout"));
    const { result } = renderHook(() => useSponsoredSend(), { wrapper, initialState: flagOn });

    await act(async () => {});

    expect(result.current.eligibilityPending).toBe(false);
    expect(mockUseSponsoredFeeQuote).toHaveBeenLastCalledWith(
      expect.objectContaining({ eligibility: "blocked" }),
    );
  });

  it("drives the orchestration with the TRON network and the local seam kind", () => {
    renderHook(() => useSponsoredSend(), { wrapper, initialState: flagOn });

    expect(mockUseSponsoredSendOrchestration).toHaveBeenCalledWith(
      expect.objectContaining({ network: "tron", kind: "local" }),
    );
  });

  it.each(["tronify", "tronify-trx"])(
    "selectOption(%s)/selectStandard toggle selectedFeeOptionId and the sponsored marker",
    async id => {
      offering([usdtOffer(), trxOffer()]);
      const { result } = await renderAndSelect(id);

      expect(result.current.selectedFeeOptionId).toBe(id);
      expect(result.current.sponsoredSelected).toBe(true);
      expect(mockUpdateTransaction).toHaveBeenLastCalledWith(expect.any(Function));
      expect(mockUpdateTransaction.mock.calls.at(-1)![0]({})).toEqual({ sponsored: true });

      await act(async () => {
        result.current.selectStandard();
      });
      expect(result.current.selectedFeeOptionId).toBe("standard");
      expect(mockUpdateTransaction.mock.calls.at(-1)![0]({})).toEqual({ sponsored: false });
    },
  );

  it("reverts to standard and clears the sponsored marker when the committed offer is withdrawn", async () => {
    offering([usdtOffer(), trxOffer()]);
    const { result, rerender } = await renderAndSelect("tronify-trx");

    offering([usdtOffer(), trxOffer({ state: "withdrawn", quote: null, quotedAt: null })]);
    await act(async () => {
      rerender();
    });

    expect(result.current.selectedFeeOptionId).toBe("standard");
    expect(mockUpdateTransaction.mock.calls.at(-1)![0]({})).toEqual({ sponsored: false });
  });

  it("pre-selects the live sibling once a pre-selected offer is withdrawn", async () => {
    mockUseSponsoredFeeResult.valueInFiat = WITH_FIAT;
    const dearRegular = { originalValue: 16_000_000n };
    const usdt = usdtOffer({ quote: { ...USDT_QUOTE, ...dearRegular } });
    offering([usdt, trxOffer({ quote: { ...TRX_QUOTE, ...dearRegular } })]);
    const { result, rerender } = renderHook(() => useSponsoredSend(), {
      wrapper,
      initialState: flagOn,
    });
    await act(async () => {});
    expect(result.current.selectedFeeOptionId).toBe("tronify-trx");

    offering([usdt, trxOffer({ state: "withdrawn", quote: null, quotedAt: null })]);
    await act(async () => {
      rerender();
    });

    expect(result.current.selectedFeeOptionId).toBe("tronify");
  });

  it("keeps an expired pick selected but unapproved while its sibling stays live", async () => {
    offering([usdtOffer(), trxOffer()]);
    const { result, rerender } = await renderAndSelect("tronify-trx");
    expect(result.current.approvedOffer).not.toBeNull();

    offering([usdtOffer(), trxOffer({ state: "expired" })]);
    await act(async () => {
      rerender();
    });

    expect(result.current.selectedFeeOptionId).toBe("tronify-trx");
    expect(result.current.approvedOffer).toBeNull();

    offering([usdtOffer(), trxOffer()]);
    await act(async () => {
      rerender();
    });
    expect(result.current.approvedOffer?.feeOptionId).toBe("tronify-trx");
  });

  it("keeps a pick that has no price, and flags it", async () => {
    offering([usdtOffer(), trxOffer()]);
    const { result, rerender } = await renderAndSelect("tronify-trx");
    expect(result.current.sponsoredQuoteUnavailable).toBe(false);

    offering([usdtOffer(), trxOffer({ state: "unavailable" })]);
    await act(async () => {
      rerender();
    });

    expect(result.current.selectedFeeOptionId).toBe("tronify-trx");
    expect(result.current.sponsoredQuoteUnavailable).toBe(true);
    expect(result.current.approvedOffer).toBeNull();
  });

  it("keeps the pick and the transaction when its offer is withdrawn on the rent screen", async () => {
    offering([usdtOffer(), trxOffer()]);
    const { result, rerender } = await renderAndSelect("tronify-trx");
    mockUpdateTransaction.mockClear();

    mockCurrentStep = SEND_FLOW_STEP.SPONSORED_RENT_SIGNATURE;
    offering([usdtOffer(), trxOffer({ state: "withdrawn", quote: null, quotedAt: null })]);
    await act(async () => {
      rerender();
    });

    expect(result.current.selectedFeeOptionId).toBe("tronify-trx");
    expect(mockUpdateTransaction).not.toHaveBeenCalled();
  });

  it("keeps a committed TRX pick while its quote reloads after USDT's", async () => {
    offering([usdtOffer(), trxOffer()]);
    const { result, rerender } = await renderAndSelect("tronify-trx");

    offering([usdtOffer(), trxOffer({ state: "loading", quote: null, quotedAt: null })]);
    await act(async () => {
      rerender();
    });

    expect(result.current.selectedFeeOptionId).toBe("tronify-trx");
    expect(result.current.approvedOffer).toBeNull();
  });

  it("reverts to standard when the flag is off", async () => {
    offering([usdtOffer()]);
    const { result } = renderHook(() => useSponsoredSend(), { wrapper });
    await act(async () => {});

    await act(async () => {
      result.current.selectOption("tronify");
    });

    expect(result.current.selectedFeeOptionId).toBe("standard");
  });

  it("keeps the sponsored selection when its offer is withdrawn after the flow left IDLE", async () => {
    offering([usdtOffer()]);
    const { result, rerender } = await renderAndSelect("tronify");
    mockUpdateTransaction.mockClear();

    mockSponsoredState.phase = "TRANSFER";
    offering([usdtOffer({ state: "withdrawn", quote: null, quotedAt: null })]);
    await act(async () => {
      rerender();
    });

    expect(result.current.selectedFeeOptionId).toBe("tronify");
    expect(mockUpdateTransaction).not.toHaveBeenCalled();
  });

  describe("the approved offer", () => {
    it("approves the committed offer for the transfer being sent", async () => {
      offering([usdtOffer(), trxOffer()]);
      mockUseSponsoredFeeResult.valueInFiat = WITH_FIAT;
      const { result } = await renderAndSelect("tronify-trx");

      expect(result.current.approvedOffer).toMatchObject({
        feeOptionId: "tronify-trx",
        asset: TRX_FEE_ASSET,
        rent: 2_000_000n,
        networkFees: { rentPayment: 268_000n, transfer: 132_000n },
        transfer: SENT_TRANSFER,
        comparison: expect.objectContaining({
          comparedIn: "fiat",
          regularFee: 6_430_000n,
          fiatCurrency: expect.objectContaining({ ticker: "USD" }),
        }),
      });
    });

    it("approves nothing while Regular is picked", () => {
      offering([usdtOffer()]);
      const { result } = renderHook(() => useSponsoredSend(), { wrapper, initialState: flagOn });

      expect(result.current.approvedOffer).toBeNull();
    });

    it("approves nothing until the transfer's intent is built", async () => {
      mockBuildIntent.mockReturnValue(new Promise(() => {}));
      try {
        offering([usdtOffer()]);
        const { result } = await renderAndSelect("tronify");

        expect(result.current.selectedFeeOptionId).toBe("tronify");
        expect(result.current.approvedOffer).toBeNull();
      } finally {
        mockBuildIntent.mockImplementation(() => Promise.resolve(SENT_TRANSFER));
      }
    });
  });

  describe("savings", () => {
    const USDT_VS_5 = { ...USDT_QUOTE, originalValue: 20_000_000n };
    const TRX_VS_5 = { ...TRX_QUOTE, originalValue: 20_000_000n };

    beforeEach(() => {
      mockUseSponsoredFeeResult.valueInFiat = WITH_FIAT;
      offering([
        offer("tronify", TRON_USDT_FEE_ASSET, USDT_VS_5),
        offer("tronify-trx", TRX_FEE_ASSET, TRX_VS_5),
      ]);
    });

    it("nudges towards the cheapest offer, network fees included, while Regular is shown at the compared fee", async () => {
      mockEstimatedFees = new BigNumber(20_000_000);
      const { result } = await renderAndSelect("standard");

      expect(result.current.nudgeOfferId).toBe("tronify-trx");
      expect(result.current.nudgeSavingsFiatFormatted).toMatch(/4[.,]40/);
      expect(result.current.savingsFiatFormatted).toBeNull();
    });

    it("nudges towards USDT once the account can't pay the cheaper TRX option", async () => {
      mockEstimatedFees = new BigNumber(20_000_000);
      mockSendAccount = { ...mockAccount, spendableBalance: new BigNumber(2_399_999) };
      const { result } = await renderAndSelect("standard");

      expect(result.current.shortfalls).toEqual({ "tronify-trx": "native" });
      expect(result.current.nudgeOfferId).toBe("tronify");
      expect(result.current.nudgeSavingsFiatFormatted).toMatch(/1[.,]80/);
    });

    it("claims no saving when the Regular fee shown is not the one compared", async () => {
      mockEstimatedFees = new BigNumber(8_000_000);
      const { result } = await renderAndSelect("standard");

      expect(result.current.nudgeOfferId).toBe("tronify-trx");
      expect(result.current.nudgeSavingsFiatFormatted).toBeNull();
    });

    it("shows what the committed offer saves", async () => {
      const { result } = await renderAndSelect("tronify");

      expect(result.current.savingsFiatFormatted).toMatch(/1[.,]80/);
    });

    it("claims no saving for a committed offer that costs as much as Regular", async () => {
      offering([
        offer("tronify", TRON_USDT_FEE_ASSET, { ...USDT_QUOTE, originalValue: 12_800_000n }),
      ]);
      const { result } = await renderAndSelect("tronify");

      expect(result.current.sponsoredFeeAmounts).not.toBeNull();
      expect(result.current.savingsFiatFormatted).toBeNull();
    });
  });

  it("resets the orchestration when the transaction identity changes", async () => {
    const { rerender } = renderHook(() => useSponsoredSend(), { wrapper, initialState: flagOn });
    mockActions.reset.mockClear();

    mockTransaction = { family: "tron", amount: {}, recipient: "TNewRecipient" };
    await act(async () => {
      rerender();
    });

    expect(mockActions.reset).toHaveBeenCalledTimes(1);
  });

  it("resets the orchestration when useAllAmount toggles (max-send changes the intent though amount stays 0)", async () => {
    mockTransaction = { family: "tron", amount: {}, useAllAmount: false };
    const { rerender } = renderHook(() => useSponsoredSend(), { wrapper, initialState: flagOn });
    mockActions.reset.mockClear();

    mockTransaction = { family: "tron", amount: {}, useAllAmount: true };
    await act(async () => {
      rerender();
    });

    expect(mockActions.reset).toHaveBeenCalledTimes(1);
  });

  it("does not reset a max send when its amount follows the balance", async () => {
    mockTransaction = { family: "tron", amount: new BigNumber(100), useAllAmount: true };
    const { rerender } = renderHook(() => useSponsoredSend(), { wrapper, initialState: flagOn });
    mockActions.reset.mockClear();

    mockTransaction = { family: "tron", amount: new BigNumber(90), useAllAmount: true };
    await act(async () => {
      rerender();
    });

    expect(mockActions.reset).not.toHaveBeenCalled();
  });

  it("does not reset when only the orchestration's actions identity changes", async () => {
    const { rerender } = renderHook(() => useSponsoredSend(), { wrapper, initialState: flagOn });
    const nextActions = { ...mockActions, reset: jest.fn() };
    mockUseSponsoredSendOrchestration.mockReturnValueOnce({
      state: mockSponsoredState,
      actions: nextActions,
    });

    await act(async () => {
      rerender();
    });

    expect(nextActions.reset).not.toHaveBeenCalled();
    expect(mockActions.reset).not.toHaveBeenCalled();
  });

  it("passes the orchestration's actions object through unchanged", () => {
    const { result } = renderHook(() => useSponsoredSend(), { wrapper, initialState: flagOn });

    expect(result.current.actions).toBe(mockActions);
  });

  it("degrades to no seam when seam resolution rejects (no unhandled rejection)", async () => {
    mockGetSponsoredCoinApi.mockRejectedValueOnce(new Error("coin-module load failed"));

    const { result } = renderHook(() => useSponsoredSend(), { wrapper, initialState: flagOn });
    await act(async () => {});

    expect(result.current.providerName).toBe("");
    expect(mockUseSponsoredFeeQuote).toHaveBeenLastCalledWith(
      expect.objectContaining({ seam: null }),
    );
    expect(result.current.state).toBe(mockSponsoredState);
    expect(result.current.actions).toBe(mockActions);
  });

  it("ignores a pick that is not offered", async () => {
    offering([usdtOffer()]);
    const { result } = renderHook(() => useSponsoredSend(), { wrapper, initialState: flagOn });
    await act(async () => {});
    mockUpdateTransaction.mockClear();

    await act(async () => {
      result.current.selectOption("tronify-trx");
    });

    expect(result.current.selectedFeeOptionId).toBe("standard");
    expect(mockUpdateTransaction).not.toHaveBeenCalled();
  });

  describe("a rent that is still arriving", () => {
    afterEach(() => {
      mockUseSponsoredFeeQuote.mockImplementation(() => mockUseSponsoredFeeResult);
    });

    it("withholds the seam from the quote, so the sponsored option is off, and exposes rentArriving", async () => {
      mockPendingRentDelivery.rentArriving = true;
      const { result } = renderHook(() => useSponsoredSend(), { wrapper, initialState: flagOn });
      await act(async () => {});

      expect(result.current.rentArriving).toBe(true);
      expect(mockUseSponsoredFeeQuote).toHaveBeenLastCalledWith(
        expect.objectContaining({ seam: null }),
      );
      // Only the quote is held back: the rest of the flow still sees the resolved seam.
      expect(result.current.providerName).toBe("Provider");
    });

    it("hands the seam to the quote again once the rent has landed", async () => {
      mockPendingRentDelivery.rentArriving = true;
      const { result, rerender } = renderHook(() => useSponsoredSend(), {
        wrapper,
        initialState: flagOn,
      });
      await act(async () => {});

      mockPendingRentDelivery.rentArriving = false;
      await act(async () => {
        rerender();
      });

      expect(result.current.rentArriving).toBe(false);
      expect(mockUseSponsoredFeeQuote).toHaveBeenLastCalledWith(
        expect.objectContaining({ seam: mockSeam }),
      );
    });

    it("should move a sponsored pick back to the standard fee when a rent starts arriving", async () => {
      // As the real quote does: no seam, no offer.
      mockUseSponsoredFeeQuote.mockImplementation((...args: unknown[]) => {
        const seamed = (args[0] as { seam: unknown }).seam !== null;
        return {
          ...mockUseSponsoredFeeResult,
          available: seamed,
          offers: seamed ? [usdtOffer()] : [],
        };
      });
      const { result, rerender } = await renderAndSelect("tronify");
      expect(result.current.selectedFeeOptionId).toBe("tronify");

      mockPendingRentDelivery.rentArriving = true;
      await act(async () => {
        rerender();
      });

      expect(result.current.selectedFeeOptionId).toBe("standard");
      expect(mockUpdateTransaction.mock.calls.at(-1)![0]({})).toEqual({ sponsored: false });
    });
  });

  describe("a rent that has been delivered", () => {
    it("re-estimates once with a copy of the transaction", async () => {
      const { rerender } = renderHook(() => useSponsoredSend(), { wrapper, initialState: flagOn });
      await act(async () => {});
      expect(mockUpdateTransaction).not.toHaveBeenCalled();

      mockPendingRentDelivery.deliveredAt = 1_000;
      await act(async () => {
        rerender();
      });

      expect(mockUpdateTransaction).toHaveBeenCalledTimes(1);
      const updater = mockUpdateTransaction.mock.calls[0]![0] as (
        transaction: Record<string, unknown>,
      ) => Record<string, unknown>;
      const transaction = { family: "tron", amount: {} };
      const copy = updater(transaction);
      expect(copy).toEqual(transaction);
      expect(copy).not.toBe(transaction);
    });

    it("does not re-estimate again on later renders of the same delivery", async () => {
      const { rerender } = renderHook(() => useSponsoredSend(), { wrapper, initialState: flagOn });
      await act(async () => {});
      mockPendingRentDelivery.deliveredAt = 1_000;
      await act(async () => {
        rerender();
      });

      mockTransaction = { family: "tron", amount: {}, recipient: "TNewRecipient" };
      await act(async () => {
        rerender();
      });
      await act(async () => {
        rerender();
      });

      expect(mockUpdateTransaction).toHaveBeenCalledTimes(1);
    });

    it("re-estimates again for a later delivery", async () => {
      const { rerender } = renderHook(() => useSponsoredSend(), { wrapper, initialState: flagOn });
      await act(async () => {});
      mockPendingRentDelivery.deliveredAt = 1_000;
      await act(async () => {
        rerender();
      });

      mockPendingRentDelivery.deliveredAt = 2_000;
      await act(async () => {
        rerender();
      });

      expect(mockUpdateTransaction).toHaveBeenCalledTimes(2);
    });

    it.each([SEND_FLOW_STEP.RECIPIENT, SEND_FLOW_STEP.SIGNATURE])(
      "should wait for the Amount step when the delivery lands on %s",
      async step => {
        mockCurrentStep = step;
        const { rerender } = renderHook(() => useSponsoredSend(), {
          wrapper,
          initialState: flagOn,
        });
        await act(async () => {});

        mockPendingRentDelivery.deliveredAt = 1_000;
        await act(async () => {
          rerender();
        });
        expect(mockUpdateTransaction).not.toHaveBeenCalled();

        mockCurrentStep = SEND_FLOW_STEP.AMOUNT;
        await act(async () => {
          rerender();
        });
        mockCurrentStep = SEND_FLOW_STEP.SIGNATURE;
        await act(async () => {
          rerender();
        });
        mockCurrentStep = SEND_FLOW_STEP.AMOUNT;
        await act(async () => {
          rerender();
        });

        expect(mockUpdateTransaction).toHaveBeenCalledTimes(1);
      },
    );
  });

  describe("the TX-A rent reservation", () => {
    const RENT_PAYMENT: RentPayment = { asset: TRON_USDT_FEE_ASSET, amount: 3_200_000n };

    type OrchestrationParams = Parameters<typeof useSponsoredSendOrchestration>[0];
    const RESERVATION: RentReservation = {
      paymentTxId: "txA",
      payerAddress: "TPayer",
      rentPayment: RENT_PAYMENT,
      networkFee: 268_000n,
      reservationSequence: "123.5",
    };
    const TRON_ACCOUNT = createMockAccount({
      id: "acc_tron",
      currency: getCryptoCurrencyById("tron"),
      subAccounts: [USDT_ACCOUNT],
    });

    async function renderAndGetHandlers() {
      renderHook(() => useSponsoredSend(), { wrapper, initialState: flagOn });
      await act(async () => {});
      return mockUseSponsoredSendOrchestration.mock.calls.at(-1)?.[0] as OrchestrationParams;
    }

    const applyAccountUpdates = () =>
      mockUpdateAccountWithUpdater.mock.calls.reduce((account, [accountId, updater]) => {
        expect(accountId).toBe("acc_tron");
        return (updater as (account: Account) => Account)(account);
      }, TRON_ACCOUNT);

    beforeEach(() => {
      mockUpdateAccountWithUpdater.mockClear();
    });

    it("locks a USDT rent on the USDT sub-account and leaves the TRX balance alone", async () => {
      const { reserveRentPayment } = await renderAndGetHandlers();

      act(() => reserveRentPayment(RESERVATION));

      const account = applyAccountUpdates();
      const usdtPending = account.subAccounts?.[0]?.pendingOperations ?? [];
      expect(usdtPending).toHaveLength(1);
      expect(usdtPending[0]).toMatchObject({
        type: "OUT",
        hash: "txA",
        accountId: USDT_ACCOUNT.id,
        senders: ["TPayer"],
      });
      expect(getPendingTokenSpent(usdtPending).toString()).toBe("3200000");
      expect(account.pendingOperations).toEqual([]);
    });

    it("locks a TRX rent and its network fee on the main account", async () => {
      const { reserveRentPayment } = await renderAndGetHandlers();

      act(() =>
        reserveRentPayment({
          ...RESERVATION,
          rentPayment: { asset: TRX_FEE_ASSET, amount: 2_000_000n },
        }),
      );

      const account = applyAccountUpdates();
      expect(getPendingNativeSpent(account.pendingOperations).toString()).toBe("2268000");
      expect(account.subAccounts?.[0]?.pendingOperations).toEqual([]);
    });

    it("unlocks a rent once its payment is known to have failed", async () => {
      const { reserveRentPayment, releasePendingOperation } = await renderAndGetHandlers();
      act(() => reserveRentPayment(RESERVATION));

      act(() => releasePendingOperation("txA"));

      expect(mockUpdateAccountWithUpdater).toHaveBeenCalledTimes(2);
      expect(applyAccountUpdates().subAccounts?.[0]?.pendingOperations).toEqual([]);
    });
  });

  describe("Max with the sponsored fee", () => {
    const FEE_TOKEN = createMockTronUsdtAccount({
      parentId: "acc_tron",
      balance: new BigNumber(10_000_000),
      spendableBalance: new BigNumber(10_000_000),
    });

    beforeEach(() => {
      mockSendAccount = FEE_TOKEN;
      mockParentAccount = mockAccount;
      mockTransaction = { family: "tron", amount: new BigNumber(0), useAllAmount: true };
      mockUpdateTransaction.mockImplementation(
        (updater: (tx: Record<string, unknown>) => Record<string, unknown>) => {
          mockTransaction = updater(mockTransaction);
        },
      );
      offering([usdtOffer({ feeTokenAccount: FEE_TOKEN }), trxOffer()]);
    });

    afterEach(() => {
      mockUpdateTransaction.mockReset();
    });

    // The real send flow re-renders on every transaction change; this mock needs an explicit rerender.
    async function renderAndSelectSponsored(id = "tronify") {
      const hook = await renderAndSelect(id);
      await act(async () => {
        hook.rerender();
      });
      return hook;
    }

    const sentAmount = () => String(mockTransaction.amount);

    it("snaps Max once to what the fee token leaves after the rent and its margin", async () => {
      const { result, rerender } = await renderAndSelectSponsored();

      expect(mockTransaction.useAllAmount).toBe(false);
      expect(sentAmount()).toBe("6768000");
      expect(result.current.sponsoredMaxAmount?.toString()).toBe("6768000");
      mockUpdateTransaction.mockClear();

      offering([
        usdtOffer({ feeTokenAccount: FEE_TOKEN, quote: { ...USDT_QUOTE, value: 3_000_000n } }),
      ]);
      await act(async () => {
        rerender();
      });

      expect(sentAmount()).toBe("6768000");
      expect(mockUpdateTransaction).not.toHaveBeenCalled();
    });

    it("snaps Max down by the rent of a pre-selected USDT option", async () => {
      mockParentAccount = { ...mockAccount, spendableBalance: new BigNumber(0) };

      const { result } = renderHook(() => useSponsoredSend(), { wrapper, initialState: flagOn });
      await act(async () => {});

      expect(result.current.selectedFeeOptionId).toBe("tronify");
      expect(mockTransaction).toMatchObject({ useAllAmount: false, sponsored: true });
      expect(sentAmount()).toBe("6768000");
    });

    it("snaps once a quote that arrives after the selection lands", async () => {
      offering([
        usdtOffer({ feeTokenAccount: FEE_TOKEN, state: "loading", quote: null, quotedAt: null }),
      ]);
      const { rerender } = await renderAndSelectSponsored();

      expect(mockTransaction.useAllAmount).toBe(true);

      offering([usdtOffer({ feeTokenAccount: FEE_TOKEN })]);
      await act(async () => {
        rerender();
      });

      expect(mockTransaction.useAllAmount).toBe(false);
      expect(sentAmount()).toBe("6768000");
    });

    it("restores Max on the standard option while the amount is still the snapped one", async () => {
      const { result } = await renderAndSelectSponsored();
      expect(sentAmount()).toBe("6768000");

      await act(async () => {
        result.current.selectStandard();
      });

      expect(mockTransaction).toMatchObject({ useAllAmount: true, sponsored: false });
      expect(sentAmount()).toBe("0");
    });

    it("keeps an amount the user edited after the snap", async () => {
      const { result } = await renderAndSelectSponsored();
      expect(sentAmount()).toBe("6768000");
      mockTransaction = { ...mockTransaction, amount: new BigNumber(5_000_000) };

      await act(async () => {
        result.current.selectStandard();
      });

      expect(mockTransaction).toMatchObject({ useAllAmount: false, sponsored: false });
      expect(sentAmount()).toBe("5000000");
    });

    it("restores Max when the committed offer is withdrawn", async () => {
      const { rerender } = await renderAndSelectSponsored();
      expect(sentAmount()).toBe("6768000");

      offering([
        usdtOffer({ feeTokenAccount: FEE_TOKEN, state: "withdrawn", quote: null, quotedAt: null }),
      ]);
      await act(async () => {
        rerender();
      });

      expect(mockTransaction).toMatchObject({ useAllAmount: true, sponsored: false });
    });

    it("snaps again when Max is pressed again", async () => {
      const { rerender } = await renderAndSelectSponsored();
      mockUpdateTransaction.mockClear();

      mockTransaction = { ...mockTransaction, useAllAmount: true, amount: new BigNumber(0) };
      await act(async () => {
        rerender();
      });

      expect(sentAmount()).toBe("6768000");
      expect(mockUpdateTransaction).toHaveBeenCalledTimes(1);
    });

    it("leaves Max alone when the send spends another asset", async () => {
      mockSendAccount = mockAccount;
      mockParentAccount = null;

      await renderAndSelectSponsored();

      expect(mockTransaction.useAllAmount).toBe(true);
      expect(sentAmount()).toBe("0");
    });

    it("leaves Max alone when nothing is left after the rent and its margin", async () => {
      const tightToken = createMockTronUsdtAccount({
        parentId: "acc_tron",
        balance: new BigNumber(3_232_000),
        spendableBalance: new BigNumber(3_232_000),
      });
      mockSendAccount = tightToken;
      offering([usdtOffer({ feeTokenAccount: tightToken })]);

      const { result } = await renderAndSelectSponsored();

      expect(result.current.sponsoredMaxAmount?.toString()).toBe("0");
      expect(mockTransaction.useAllAmount).toBe(true);
    });

    it("snaps Max to the whole sent token when the rent is paid in TRX", async () => {
      const { result } = await renderAndSelectSponsored("tronify-trx");

      expect(mockTransaction).toMatchObject({ useAllAmount: false, sponsored: true });
      expect(sentAmount()).toBe("10000000");
      expect(result.current.sponsoredMaxAmount).toBeNull();
    });

    it("moves a snapped USDT Max to the TRX one, and back to Max on Regular", async () => {
      const { result, rerender } = await renderAndSelectSponsored();
      expect(sentAmount()).toBe("6768000");

      await act(async () => {
        result.current.selectOption("tronify-trx");
      });
      await act(async () => {
        rerender();
      });
      expect(sentAmount()).toBe("10000000");

      await act(async () => {
        result.current.selectStandard();
      });
      expect(mockTransaction).toMatchObject({ useAllAmount: true, sponsored: false });
    });
  });
});
