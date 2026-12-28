import React from "react";
import { act, renderHook } from "@testing-library/react-native";
import BigNumber from "bignumber.js";
import { track } from "@shared/analytics";
import {
  SPONSORED_PHASE,
  STANDARD_FEE_OPTION_ID,
  type SponsoredEligibility,
  type SponsoredPhase,
} from "@ledgerhq/live-common/flows/send/sponsored/types";
import {
  SponsoredSendProvider,
  useIsSponsoredSelected,
  useSponsoredSend,
} from "../SponsoredSendContext";

type MockTransaction = { amount: BigNumber; useAllAmount: boolean; sponsored?: boolean };

const mockUpdateTransaction = jest.fn();
const mockDispatch = jest.fn();
const mockReset = jest.fn();
let mockTransaction: MockTransaction;
let mockPhase: SponsoredPhase;
let mockMainAccount: ReturnType<typeof tronAccount>;
let mockRentPayment: { asset: unknown; amount: bigint } | null;
let mockIsSigning: boolean;
let mockRentArriving: boolean;
let mockEligibility: SponsoredEligibility;
let mockHasSeam: boolean;
let mockRentDeliveredAt: number | null;
let mockUnmemoizedUpdateTransaction: boolean;
let mockEstimatedFees: BigNumber | undefined;
let mockOffers: Record<string, unknown>[];
const NO_FIAT = () => null;
/** 1 USDT = 87.5 cents; 13 TRX = 360 cents. */
const WITH_FIAT = (asset: { type: string }, amount: bigint) =>
  new BigNumber(amount.toString())
    .times(asset.type === "native" ? 360 : 280)
    .div(asset.type === "native" ? 13_000_000 : 3_200_000);
let mockValueInFiat: (asset: { type: string }, amount: bigint) => BigNumber | null;
const mockUseSponsoredFeeQuote = jest.fn((params: { seam: unknown }) => {
  const offers = params.seam ? mockOffers : [];
  return {
    available: offers.some(offer => offer.state !== "withdrawn"),
    offers,
    loading: false,
    valueInFiat: mockValueInFiat,
  };
});
const TRX_UNIT = { name: "TRX", code: "TRX", magnitude: 6 };
const USDT_UNIT = { name: "USDT", code: "USDT", magnitude: 6 };

jest.mock("@features/platform-feature-flags", () => ({
  useFeature: () => ({ enabled: true }),
}));
jest.mock("~/context/hooks", () => ({
  useDispatch: () => mockDispatch,
  useSelector: (selector: () => unknown) => selector(),
}));
jest.mock("~/reducers/settings", () => ({
  counterValueCurrencySelector: () => ({ units: [{ name: "Euro", code: "EUR", magnitude: 2 }] }),
}));
jest.mock("LLM/hooks/useAccountUnit", () => ({
  useMaybeAccountUnit: () => TRX_UNIT,
}));
jest.mock("../SendSignatureContext", () => ({
  useSendSignature: () => ({ isSigning: mockIsSigning }),
}));
jest.mock("~/actions/accounts", () => ({
  updateAccountWithUpdater: (payload: unknown) => ({ type: "UPDATE", payload }),
}));
jest.mock("../SendFlowContext", () => ({
  useSendFlowData: () => ({
    state: {
      account: { account: feeTokenAccount, parentAccount: { id: "tron" } },
      transaction: {
        transaction: mockTransaction,
        status: mockEstimatedFees ? { estimatedFees: mockEstimatedFees } : undefined,
      },
    },
  }),
  useSendFlowActions: () => ({
    transaction: {
      updateTransaction: mockUnmemoizedUpdateTransaction
        ? (...args: unknown[]) => mockUpdateTransaction(...args)
        : mockUpdateTransaction,
    },
  }),
}));
jest.mock("@ledgerhq/live-common/flows/send/sponsored/useSponsoredSendSession", () => ({
  useSponsoredSendSession: jest.fn(),
}));
jest.mock("@ledgerhq/live-common/flows/send/sponsored/useSponsoredFeeQuote", () => ({
  ...jest.requireActual("@ledgerhq/live-common/flows/send/sponsored/useSponsoredFeeQuote"),
  useSponsoredFeeQuote: (params: { seam: unknown }) => mockUseSponsoredFeeQuote(params),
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

const { useSponsoredSendSession } = jest.requireMock(
  "@ledgerhq/live-common/flows/send/sponsored/useSponsoredSendSession",
);

const SEAM = {
  feeOptionId: "sponsored",
  providerName: "Provider",
  providerTermsUrl: "https://provider.example/terms",
  waivesErrorKeys: ["gasPrice"],
  waivesWarningKeys: ["amount"],
};
const USDT_ASSET = { type: "trc20", assetReference: "TUSDT", unit: USDT_UNIT };
const TRX_ASSET = { type: "native", unit: TRX_UNIT };
const QUOTE = {
  feeAsset: USDT_ASSET,
  value: 3_200_000n,
  originalValue: 13_000_000n,
  networkFees: { rentPayment: 0n, transfer: 0n },
};
const TRX_QUOTE = {
  feeAsset: TRX_ASSET,
  value: 2_000_000n,
  originalValue: 13_000_000n,
  networkFees: { rentPayment: 268_000n, transfer: 132_000n },
};
const INTENT = {
  sender: "TSender",
  recipient: "TRecipient",
  asset: { type: "trc20", assetReference: "TUSDT" },
  amount: 1_000_000n,
};
// The send spends the fee token itself.
const feeTokenAccount = {
  id: "usdt",
  type: "TokenAccount",
  spendableBalance: new BigNumber(10_000_000),
  pendingOperations: [],
};
const tronAccount = (spendable = 100_000_000) => ({
  id: "tron",
  type: "Account",
  spendableBalance: new BigNumber(spendable),
  pendingOperations: [],
});
const usdtOffer = (overrides: Record<string, unknown> = {}) => ({
  id: "tronify",
  feeAsset: USDT_ASSET,
  quote: QUOTE,
  quotedAt: Date.now(),
  state: "live",
  feeTokenAccount,
  ...overrides,
});
const trxOffer = (overrides: Record<string, unknown> = {}) => ({
  id: "tronify-trx",
  feeAsset: TRX_ASSET,
  quote: TRX_QUOTE,
  quotedAt: Date.now(),
  state: "live",
  feeTokenAccount: null,
  ...overrides,
});
const WITHDRAWN = { state: "withdrawn", quote: null, quotedAt: null };
// 10 USDT spendable, less the 3.2 USDT rent and its 1% margin.
const SNAPPED_MAX = new BigNumber(6_768_000);

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <SponsoredSendProvider>{children}</SponsoredSendProvider>
);

const renderContext = () =>
  renderHook(() => ({ value: useSponsoredSend(), selected: useIsSponsoredSelected() }), {
    wrapper,
  });

/** Applies every `updateTransaction` updater so far, the way the send flow's store does. */
const applyUpdates = () => {
  for (const [updater] of mockUpdateTransaction.mock.calls) {
    mockTransaction = updater(mockTransaction);
  }
  mockUpdateTransaction.mockClear();
};

const renderSelected = (id = "tronify") => {
  const rendered = renderContext();
  act(() => rendered.result.current.value.selectOption(id));
  applyUpdates();
  rendered.rerender({});
  applyUpdates();
  rendered.rerender({});
  return rendered;
};

beforeEach(() => {
  jest.clearAllMocks();
  mockTransaction = { amount: new BigNumber(1_000_000), useAllAmount: false };
  mockPhase = SPONSORED_PHASE.IDLE;
  mockMainAccount = tronAccount();
  mockRentPayment = null;
  mockIsSigning = false;
  mockRentArriving = false;
  mockEligibility = "allowed";
  mockHasSeam = true;
  mockRentDeliveredAt = null;
  mockUnmemoizedUpdateTransaction = false;
  mockEstimatedFees = undefined;
  mockOffers = [usdtOffer(), trxOffer()];
  mockValueInFiat = NO_FIAT;
  const actions = { reset: mockReset };
  (useSponsoredSendSession as jest.Mock).mockImplementation(() => ({
    mainAccount: mockMainAccount,
    seam: mockHasSeam ? SEAM : null,
    eligibility: mockEligibility,
    intent: INTENT,
    intentFailed: false,
    state: { phase: mockPhase, rentPayment: mockRentPayment },
    actions,
    rentArriving: mockRentArriving,
    rentDeliveredAt: mockRentDeliveredAt,
  }));
});

describe("SponsoredSendProvider", () => {
  it("starts on the standard fee and leaves the transaction untouched", () => {
    const { result } = renderContext();

    expect(result.current.selected).toBe(false);
    expect(result.current.value.selectedFeeOptionId).toBe(STANDARD_FEE_OPTION_ID);
    expect(mockUpdateTransaction).not.toHaveBeenCalled();
  });

  it("hands the session's eligibility to useSponsoredFeeQuote", () => {
    mockEligibility = "blocked";
    renderContext();

    expect(mockUseSponsoredFeeQuote).toHaveBeenLastCalledWith(
      expect.objectContaining({ eligibility: "blocked" }),
    );
  });

  it.each<[string, SponsoredEligibility, boolean, boolean, boolean]>([
    ["pending with a seam", "pending", true, false, true],
    ["pending while a rent is arriving", "pending", true, true, true],
    ["pending without a seam", "pending", false, false, false],
    ["allowed", "allowed", true, false, false],
    ["blocked", "blocked", true, false, false],
    ["not applicable", "notApplicable", true, false, false],
  ])(
    "derives eligibilityPending from the session when %s",
    (_name, eligibility, hasSeam, rentArriving, expected) => {
      mockEligibility = eligibility;
      mockHasSeam = hasSeam;
      mockRentArriving = rentArriving;
      const { result } = renderContext();

      expect(result.current.value.eligibilityPending).toBe(expected);
      expect(result.current.value.sponsorshipAllowed).toBe(eligibility === "allowed");
    },
  );

  it("exposes the seam's identity and the offers, with nothing committed on Regular", () => {
    const { result } = renderContext();

    expect(result.current.value).toMatchObject({
      mainAccount: mockMainAccount,
      providerName: "Provider",
      providerTermsUrl: "https://provider.example/terms",
      waivesErrorKeys: ["gasPrice"],
      waivesWarningKeys: ["amount"],
      waivesNativeFee: false,
      reviewReady: true,
      feeCurrencyTicker: "",
      available: true,
      committedOffer: null,
      approvedOffer: null,
      feeTokenAccount: null,
      shortfalls: {},
      sponsoredShortfall: null,
      sponsorshipAllowed: true,
    });
    expect(result.current.value.offers.map(offer => offer.id)).toEqual(["tronify", "tronify-trx"]);
  });

  it.each([
    ["tronify", "USDT", feeTokenAccount],
    ["tronify-trx", "TRX", null],
  ])(
    "marks the transaction sponsored on selectOption(%s), and clears it on selectStandard",
    (id, ticker, tokenAccount) => {
      const { result, rerender } = renderContext();

      act(() => result.current.value.selectOption(id));
      applyUpdates();
      rerender({});

      expect(result.current.selected).toBe(true);
      expect(result.current.value.committedOffer?.id).toBe(id);
      expect(result.current.value.feeCurrencyTicker).toBe(ticker);
      expect(result.current.value.feeTokenAccount).toBe(tokenAccount);
      expect(result.current.value.waivesNativeFee).toBe(true);
      expect(mockTransaction.sponsored).toBe(true);

      act(() => result.current.value.selectStandard());
      applyUpdates();
      rerender({});

      expect(result.current.selected).toBe(false);
      expect(mockTransaction.sponsored).toBe(false);
    },
  );

  it("ignores a pick while no seam has resolved", () => {
    (useSponsoredSendSession as jest.Mock).mockImplementation(() => ({
      mainAccount: mockMainAccount,
      seam: null,
      intent: null,
      intentFailed: false,
      state: { phase: mockPhase },
      actions: { reset: mockReset },
      rentArriving: false,
      rentDeliveredAt: null,
    }));
    const { result } = renderContext();

    act(() => result.current.value.selectOption("tronify"));

    expect(result.current.selected).toBe(false);
    expect(mockUpdateTransaction).not.toHaveBeenCalled();
  });

  it("prices the committed fee in its asset's unit and the standard fee in the account's", () => {
    mockValueInFiat = WITH_FIAT;
    const { result } = renderSelected();

    const amounts = result.current.value.sponsoredFeeAmounts;
    expect(amounts?.sponsored.secondaryValue).toBe("3.2\u00a0USDT");
    expect(amounts?.standard.secondaryValue).toBe("13\u00a0TRX");
    expect(amounts?.sponsored.value).toMatch(/^2\.8\sEUR$/);
    expect(amounts?.standard.value).toMatch(/^3\.6\sEUR$/);
    expect(amounts?.sponsored.originalValue).toMatch(/^3\.6\sEUR$/);
  });

  it("has no committed fee amounts before its quote", () => {
    mockOffers = [usdtOffer({ state: "loading", quote: null, quotedAt: null })];
    const { result } = renderSelected();

    expect(result.current.value.sponsoredFeeAmounts).toBeNull();
  });

  it("formats the committed offer's saving in the countervalue, and hides one that isn't positive", () => {
    mockValueInFiat = WITH_FIAT;
    const { result, rerender } = renderSelected();
    expect(result.current.value.savingsFiatFormatted).toMatch(/^0\.8\sEUR$/);

    mockOffers = [usdtOffer({ quote: { ...QUOTE, originalValue: 10_111_112n } }), trxOffer()];
    rerender({});

    expect(result.current.value.savingsFiatFormatted).toBeNull();
  });

  it("nudges towards the cheapest offer only while Regular shows the fee it was compared with", () => {
    mockValueInFiat = WITH_FIAT;
    mockEstimatedFees = new BigNumber(13_000_000);
    const { result, rerender } = renderContext();

    expect(result.current.value.nudgeOfferId).toBe("tronify-trx");
    expect(result.current.value.nudgeSavingsFiatFormatted).toMatch(/^2\.94\sEUR$/);

    mockEstimatedFees = new BigNumber(5_000_000);
    rerender({});

    expect(result.current.value.nudgeSavingsFiatFormatted).toBeNull();
  });

  it("nudges towards USDT once the account can't pay the cheaper TRX option", () => {
    mockValueInFiat = WITH_FIAT;
    mockEstimatedFees = new BigNumber(13_000_000);
    mockMainAccount = tronAccount(2_399_999);
    const { result } = renderContext();

    expect(result.current.value.shortfalls).toEqual({ "tronify-trx": "native" });
    expect(result.current.value.nudgeOfferId).toBe("tronify");
    expect(result.current.value.nudgeSavingsFiatFormatted).toMatch(/^0\.8\sEUR$/);
  });

  it("withdraws the option when the intent build fails", () => {
    (useSponsoredSendSession as jest.Mock).mockImplementation(() => ({
      mainAccount: mockMainAccount,
      seam: SEAM,
      intent: null,
      intentFailed: true,
      state: { phase: mockPhase },
      actions: { reset: mockReset },
      rentArriving: false,
      rentDeliveredAt: null,
    }));

    renderContext();

    expect(mockUseSponsoredFeeQuote).toHaveBeenLastCalledWith(
      expect.objectContaining({ intentFailed: true }),
    );
  });

  it.each([
    [SPONSORED_PHASE.IDLE, true],
    [SPONSORED_PHASE.RENT_SIGNING, false],
    [SPONSORED_PHASE.FAILED, false],
  ])("refreshes the quote in phase %s: %s", (phase, refresh) => {
    mockPhase = phase;
    renderContext();

    expect(mockUseSponsoredFeeQuote).toHaveBeenLastCalledWith(expect.objectContaining({ refresh }));
  });

  it("approves the committed offer for the transfer, and Review with it", () => {
    const { result } = renderSelected("tronify-trx");

    expect(result.current.value.approvedOffer).toMatchObject({
      feeOptionId: "tronify-trx",
      asset: TRX_ASSET,
      rent: 2_000_000n,
      transfer: INTENT,
    });
    expect(result.current.value.reviewReady).toBe(true);
  });

  it.each([
    ["its quote reloads", [usdtOffer({ state: "loading", quote: null, quotedAt: null })]],
    ["its quote expired while a sibling stays live", [usdtOffer({ state: "expired" }), trxOffer()]],
  ])("holds Review on the committed offer while %s, and keeps waiving meanwhile", (_, offers) => {
    const { result, rerender } = renderSelected();
    expect(result.current.value.reviewReady).toBe(true);

    mockOffers = offers;
    rerender({});

    expect(result.current.selected).toBe(true);
    expect(result.current.value.reviewReady).toBe(false);
    expect(result.current.value.waivesNativeFee).toBe(true);
    expect(result.current.value.approvedOffer).toBeNull();
  });

  it("flags a pick without a price until its rent is paid", () => {
    const { result, rerender } = renderSelected();
    mockOffers = [usdtOffer({ state: "unavailable" }), trxOffer()];
    rerender({});

    expect(result.current.selected).toBe(true);
    expect(result.current.value.sponsoredQuoteUnavailable).toBe(true);
    expect(result.current.value.reviewReady).toBe(false);

    mockPhase = SPONSORED_PHASE.TRANSFER;
    rerender({});

    expect(result.current.value.sponsoredQuoteUnavailable).toBe(false);
    expect(result.current.value.reviewReady).toBe(true);
  });

  it("resumes Review once the committed offer itself refreshes", () => {
    const { result, rerender } = renderSelected();
    mockOffers = [usdtOffer({ state: "expired" }), trxOffer()];
    rerender({});

    mockOffers = [usdtOffer(), trxOffer()];
    rerender({});

    expect(result.current.value.reviewReady).toBe(true);
  });

  it("keeps a committed TRX pick while its quote reloads after USDT's", () => {
    const { result, rerender } = renderSelected("tronify-trx");

    mockOffers = [usdtOffer(), trxOffer({ state: "loading", quote: null, quotedAt: null })];
    rerender({});
    applyUpdates();

    expect(result.current.value.selectedFeeOptionId).toBe("tronify-trx");
    expect(mockTransaction.sponsored).toBe(true);
  });

  it("keeps Review ready on the standard fee while no offer is left", () => {
    mockOffers = [];
    const { result } = renderContext();

    expect(result.current.value.reviewReady).toBe(true);
  });

  it("flags a sponsored pick the fee token can't cover, and blocks nothing on the standard fee", () => {
    mockTransaction = { amount: new BigNumber(9_000_000), useAllAmount: false };
    const { result, rerender } = renderContext();
    expect(result.current.value.sponsoredShortfall).toBeNull();

    act(() => result.current.value.selectOption("tronify"));
    applyUpdates();
    rerender({});

    expect(result.current.selected).toBe(true);
    expect(result.current.value.sponsoredShortfall).toBe("feeToken");
  });

  it("reverts to the standard fee when the committed offer is withdrawn", () => {
    const { result, rerender } = renderSelected();
    expect(result.current.selected).toBe(true);

    mockOffers = [usdtOffer(WITHDRAWN), trxOffer()];
    rerender({});
    applyUpdates();

    expect(result.current.selected).toBe(false);
    expect(mockTransaction.sponsored).toBe(false);
  });

  // TX-A is paid by then, and coin-tron stops listing the option once the energy is delivered.
  it("keeps the pick and Review ready past IDLE after the option is withdrawn", () => {
    const { result, rerender } = renderSelected();

    mockPhase = SPONSORED_PHASE.TRANSFER;
    mockOffers = [usdtOffer(WITHDRAWN)];
    rerender({});

    expect(result.current.selected).toBe(true);
    expect(result.current.value.reviewReady).toBe(true);
    expect(result.current.value.waivesNativeFee).toBe(true);
  });

  it("shows the rent TX-A pays, in its asset, for a pick committed past IDLE", () => {
    const { result, rerender } = renderSelected();
    expect(result.current.value.sponsoredCommitted).toBe(false);
    expect(result.current.value.committedRentFee).toBeNull();

    mockPhase = SPONSORED_PHASE.TRANSFER;
    mockRentPayment = { asset: QUOTE.feeAsset, amount: 3_200_000n };
    mockOffers = [usdtOffer(WITHDRAWN)];
    rerender({});

    expect(result.current.value.sponsoredCommitted).toBe(true);
    expect(result.current.value.committedRentFee).toMatch(/^3\.2\sUSDT$/);
    expect(result.current.value.feeCurrencyTicker).toBe("USDT");
  });

  it("keeps the sponsored pick while signing, even if the option disappears", () => {
    const { result, rerender } = renderSelected();

    mockIsSigning = true;
    mockOffers = [usdtOffer(WITHDRAWN)];
    rerender({});

    expect(result.current.selected).toBe(true);
  });

  it("resets a finished send once its overlay closes", () => {
    mockPhase = SPONSORED_PHASE.DONE;
    mockIsSigning = true;
    const { rerender } = renderContext();
    expect(mockReset).not.toHaveBeenCalled();

    mockIsSigning = false;
    rerender({});

    expect(mockReset).toHaveBeenCalled();
  });

  it("starts the next send on the standard fee once a sponsored send completes", () => {
    const { result, rerender } = renderSelected();

    mockPhase = SPONSORED_PHASE.DONE;
    rerender({});
    applyUpdates();
    rerender({});

    expect(mockReset).toHaveBeenCalled();
    expect(result.current.value.available).toBe(true);
    expect(result.current.selected).toBe(false);
    expect(mockTransaction.sponsored).toBe(false);
  });

  describe("a rent that is still arriving", () => {
    it("withholds the seam from the quote, so no sponsored option is offered, and exposes rentArriving", () => {
      mockRentArriving = true;
      const { result } = renderContext();

      expect(result.current.value.rentArriving).toBe(true);
      expect(result.current.value.available).toBe(false);
      expect(mockUseSponsoredFeeQuote).toHaveBeenLastCalledWith(
        expect.objectContaining({ seam: null }),
      );
    });

    it("still gives the rest of the flow the resolved seam", () => {
      mockRentArriving = true;
      const { result } = renderContext();

      expect(result.current.value.providerName).toBe("Provider");
      expect(mockUseSponsoredSendFunnelTracking).toHaveBeenLastCalledWith(
        expect.objectContaining({ provider: "sponsored" }),
      );
    });

    it("hands the seam to the quote again once the rent has landed", () => {
      mockRentArriving = true;
      const { result, rerender } = renderContext();

      mockRentArriving = false;
      rerender({});

      expect(result.current.value.rentArriving).toBe(false);
      expect(result.current.value.available).toBe(true);
      expect(mockUseSponsoredFeeQuote).toHaveBeenLastCalledWith(
        expect.objectContaining({ seam: SEAM }),
      );
    });

    it("moves a sponsored pick back to the standard fee when a rent starts arriving", () => {
      const { result, rerender } = renderSelected();
      expect(result.current.selected).toBe(true);

      mockRentArriving = true;
      rerender({});
      applyUpdates();

      expect(result.current.selected).toBe(false);
      expect(mockTransaction.sponsored).toBe(false);
    });
  });

  describe("pre-selection", () => {
    beforeEach(() => {
      mockValueInFiat = WITH_FIAT;
    });

    it("selects the cheapest option on the Amount screen, as the default", () => {
      const { result } = renderContext();
      act(() => result.current.value.setAmountFocused(true));
      applyUpdates();

      expect(result.current.value.selectedFeeOptionId).toBe("tronify-trx");
      expect(mockTransaction.sponsored).toBe(true);
      expect(mockUseSponsoredSendFunnelTracking).toHaveBeenLastCalledWith(
        expect.objectContaining({ feeOption: "tronify-trx", feeOptionOrigin: "default" }),
      );
    });

    it.each([
      ["while signing", true, SPONSORED_PHASE.IDLE],
      ["once a rent is under way", false, SPONSORED_PHASE.FAILED],
    ])("doesn't move %s", (_, isSigning, phase) => {
      mockIsSigning = isSigning;
      mockPhase = phase;
      const { result } = renderContext();

      act(() => result.current.value.setAmountFocused(true));

      expect(result.current.value.selectedFeeOptionId).toBe(STANDARD_FEE_OPTION_ID);
    });

    it("moves to the live sibling once a pre-selected offer is withdrawn", () => {
      const { result, rerender } = renderContext();
      act(() => result.current.value.setAmountFocused(true));
      applyUpdates();
      expect(result.current.value.selectedFeeOptionId).toBe("tronify-trx");

      mockOffers = [usdtOffer(), trxOffer(WITHDRAWN)];
      rerender({});
      applyUpdates();

      expect(result.current.value.selectedFeeOptionId).toBe("tronify");
      expect(mockTransaction.sponsored).toBe(true);
    });

    it("holds while the fee picker is open", () => {
      const { result, rerender } = renderContext();
      act(() => result.current.value.setAmountFocused(true));
      act(() => result.current.value.setFeePickerOpen(true));

      mockOffers = [usdtOffer(), trxOffer({ quote: { ...TRX_QUOTE, value: 12_900_000n } })];
      rerender({});
      expect(result.current.value.selectedFeeOptionId).toBe("tronify-trx");

      act(() => result.current.value.setFeePickerOpen(false));
      expect(result.current.value.selectedFeeOptionId).toBe("tronify");
    });

    it("snaps Max down by the rent of a pre-selected USDT option", () => {
      mockMainAccount = tronAccount(0);
      mockTransaction = { amount: new BigNumber(0), useAllAmount: true };
      const { result, rerender } = renderContext();
      act(() => result.current.value.setAmountFocused(true));
      applyUpdates();
      rerender({});

      expect(result.current.value.selectedFeeOptionId).toBe("tronify");
      expect(mockTransaction).toMatchObject({ useAllAmount: false, amount: SNAPPED_MAX });
    });
  });

  describe("a rent that has been delivered", () => {
    beforeEach(() => {
      mockOffers = [];
    });

    const renderOnAmount = () => {
      const rendered = renderContext();
      act(() => rendered.result.current.value.setAmountFocused(true));
      return rendered;
    };

    it("re-estimates once with a copy of the transaction", () => {
      const { rerender } = renderOnAmount();
      expect(mockUpdateTransaction).not.toHaveBeenCalled();

      mockRentDeliveredAt = 1_000;
      rerender({});

      expect(mockUpdateTransaction).toHaveBeenCalledTimes(1);
      const updater = mockUpdateTransaction.mock.calls[0][0] as (
        transaction: MockTransaction,
      ) => MockTransaction;
      const copy = updater(mockTransaction);
      expect(copy).toEqual(mockTransaction);
      expect(copy).not.toBe(mockTransaction);
    });

    it("does not re-estimate again on later renders of the same delivery", () => {
      mockUnmemoizedUpdateTransaction = true;
      const { rerender } = renderOnAmount();
      mockRentDeliveredAt = 1_000;
      rerender({});

      rerender({});
      rerender({});

      expect(mockUpdateTransaction).toHaveBeenCalledTimes(1);
    });

    it("re-estimates again for a later delivery", () => {
      const { rerender } = renderOnAmount();
      mockRentDeliveredAt = 1_000;
      rerender({});

      mockRentDeliveredAt = 2_000;
      rerender({});

      expect(mockUpdateTransaction).toHaveBeenCalledTimes(2);
    });

    it("should wait for the Amount screen when the delivery lands while it is not focused", () => {
      const { result, rerender } = renderOnAmount();
      act(() => result.current.value.setAmountFocused(false));

      mockRentDeliveredAt = 1_000;
      rerender({});
      expect(mockUpdateTransaction).not.toHaveBeenCalled();

      act(() => result.current.value.setAmountFocused(true));
      act(() => result.current.value.setAmountFocused(false));
      act(() => result.current.value.setAmountFocused(true));

      expect(mockUpdateTransaction).toHaveBeenCalledTimes(1);
    });

    it("should wait until signing ends when the delivery lands while signing", () => {
      mockIsSigning = true;
      const { rerender } = renderOnAmount();

      mockRentDeliveredAt = 1_000;
      rerender({});
      expect(mockUpdateTransaction).not.toHaveBeenCalled();

      mockIsSigning = false;
      rerender({});

      expect(mockUpdateTransaction).toHaveBeenCalledTimes(1);
    });
  });

  it("files the TX-A reservation on the main account through the store", () => {
    renderContext();
    const { reservePendingOperation } = (useSponsoredSendSession as jest.Mock).mock.calls[0][0];
    const op = { id: "op", hash: "txA", accountId: "tron", transactionSequenceNumber: 1 };

    reservePendingOperation("tron", op);

    const action = mockDispatch.mock.calls[0][0];
    expect(action.payload.accountId).toBe("tron");
    const updated = action.payload.updater({ id: "tron", pendingOperations: [] });
    expect(updated.pendingOperations).toEqual([op]);
  });

  it("drops a released TX-A reservation from the main account through the store", () => {
    renderContext();
    const { releasePendingOperation } = (useSponsoredSendSession as jest.Mock).mock.calls[0][0];

    releasePendingOperation("tron", "txA");

    const { accountId, updater } = mockDispatch.mock.calls[0][0].payload;
    expect(accountId).toBe("tron");
    expect(
      updater({ id: "tron", pendingOperations: [{ hash: "txA" }, { hash: "other" }] }),
    ).toEqual({
      id: "tron",
      pendingOperations: [{ hash: "other" }],
    });
  });

  describe("Max with the sponsored fee", () => {
    beforeEach(() => {
      mockTransaction = { amount: new BigNumber(0), useAllAmount: true };
    });

    it("snaps Max once to what the fee token leaves after the rent and its margin", () => {
      const { result } = renderSelected();

      expect(result.current.value.sponsoredMaxAmount).toEqual(SNAPPED_MAX);
      expect(mockTransaction).toMatchObject({ useAllAmount: false, amount: SNAPPED_MAX });
      expect(mockUpdateTransaction).not.toHaveBeenCalled();
    });

    it("restores Max on the standard option while the amount is still the snapped one", () => {
      const { result, rerender } = renderSelected();

      act(() => result.current.value.selectStandard());
      applyUpdates();
      rerender({});

      expect(mockTransaction).toMatchObject({ useAllAmount: true, sponsored: false });
      expect(mockTransaction.amount).toEqual(new BigNumber(0));
    });

    it("keeps an amount the user edited after the snap", () => {
      const { result, rerender } = renderSelected();
      mockTransaction = { ...mockTransaction, amount: new BigNumber(5_000_000) };
      rerender({});

      act(() => result.current.value.selectStandard());
      applyUpdates();

      expect(mockTransaction).toMatchObject({ useAllAmount: false, sponsored: false });
      expect(mockTransaction.amount).toEqual(new BigNumber(5_000_000));
    });

    it("leaves Max alone when nothing is left after the rent and its margin", () => {
      mockOffers = [
        usdtOffer({
          feeTokenAccount: { ...feeTokenAccount, spendableBalance: new BigNumber(3_000_000) },
        }),
      ];
      const { result } = renderSelected();

      expect(result.current.value.sponsoredMaxAmount?.lte(0)).toBe(true);
      expect(mockTransaction.useAllAmount).toBe(true);
    });

    it("leaves Max alone on the standard fee", () => {
      renderContext();

      expect(mockUpdateTransaction).not.toHaveBeenCalled();
    });

    it("snaps Max to the whole sent token when the rent is paid in TRX", () => {
      const { result } = renderSelected("tronify-trx");

      expect(mockTransaction).toMatchObject({ useAllAmount: false, sponsored: true });
      expect(mockTransaction.amount).toEqual(new BigNumber(10_000_000));
      expect(result.current.value.sponsoredMaxAmount).toBeNull();
    });

    it("moves a snapped USDT Max to the TRX one, and back to Max on Regular", () => {
      const { result, rerender } = renderSelected();
      expect(mockTransaction.amount).toEqual(SNAPPED_MAX);

      act(() => result.current.value.selectOption("tronify-trx"));
      applyUpdates();
      rerender({});
      applyUpdates();
      expect(mockTransaction.amount).toEqual(new BigNumber(10_000_000));

      act(() => result.current.value.selectStandard());
      applyUpdates();
      expect(mockTransaction).toMatchObject({ useAllAmount: true, sponsored: false });
    });
  });
});

describe("sponsored send funnel tracking", () => {
  it("tracks the funnel with the send flow's properties, the option and who picked it", () => {
    const { result } = renderContext();

    expect(mockUseSponsoredSendFunnelTracking).toHaveBeenLastCalledWith({
      state: { phase: SPONSORED_PHASE.IDLE, rentPayment: null },
      provider: "sponsored",
      feeOption: STANDARD_FEE_OPTION_ID,
      feeOptionOrigin: "default",
      fiatCurrency: { units: [{ name: "Euro", code: "EUR", magnitude: 2 }] },
      flowSessionId: "session-1",
      properties: { flow: "send" },
      track,
    });

    act(() => result.current.value.selectOption("tronify-trx"));

    expect(mockUseSponsoredSendFunnelTracking).toHaveBeenLastCalledWith(
      expect.objectContaining({
        provider: "sponsored",
        feeOption: "tronify-trx",
        feeOptionOrigin: "user",
      }),
    );
  });
});
