import { renderHook, act } from "tests/testSetup";
import { track } from "@shared/analytics";
import BigNumber from "bignumber.js";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { SponsoredOffer } from "@ledgerhq/live-common/flows/send/sponsored/useSponsoredFeeQuote";
import type { FeeOptionAmounts } from "@ledgerhq/live-common/flows/send/sponsored/types";
import type { SponsoredShortfalls } from "@ledgerhq/live-common/flows/send/sponsored/offerAffordability";
import {
  TRON_USDT_FEE_ASSET,
  createMockAccount,
  createMockCurrency,
  createMockTronUsdtAccount,
} from "../../../Recipient/__integrations__/__fixtures__/accounts";
import type { FeePaymentOption } from "LLD/features/Send/types";
import { openURL } from "~/renderer/linking";
import { useFeePaymentViewModel } from "../useFeePaymentViewModel";

const USDT_ID = "tronify";
const TRX_ID = "tronify-trx";
const NOW = 1_000_000;

const TRX_FEE_ASSET = { type: "native", unit: getCryptoCurrencyById("tron").units[0] } as const;
const COVERING_FEE_TOKEN = createMockTronUsdtAccount({
  balance: new BigNumber(10_000_000),
  spendableBalance: new BigNumber(10_000_000),
});

const usdtOffer = (overrides: Partial<SponsoredOffer> = {}): SponsoredOffer => ({
  id: USDT_ID,
  feeAsset: TRON_USDT_FEE_ASSET,
  quote: {
    feeAsset: TRON_USDT_FEE_ASSET,
    value: 3_223_240n,
    originalValue: 2_329_230n,
    networkFees: { rentPayment: 0n, transfer: 0n },
    topUp: { total: 0n, forPayment: 0n },
  },
  quotedAt: NOW,
  state: "live",
  feeTokenAccount: COVERING_FEE_TOKEN,
  ...overrides,
});
const trxOffer = (overrides: Partial<SponsoredOffer> = {}): SponsoredOffer => ({
  id: TRX_ID,
  feeAsset: TRX_FEE_ASSET,
  quote: {
    feeAsset: TRX_FEE_ASSET,
    value: 2_000_000n,
    originalValue: 2_329_230n,
    networkFees: { rentPayment: 268_000n, transfer: 132_000n },
    topUp: { total: 0n, forPayment: 0n },
  },
  quotedAt: NOW,
  state: "live",
  feeTokenAccount: null,
  ...overrides,
});

const FEE_OPTION_AMOUNTS: FeeOptionAmounts = {
  standard: { value: "$4.12", secondaryValue: "2.32923 TRX" },
  options: {
    [USDT_ID]: { value: "$3.22", secondaryValue: "3.22324 USDT", originalValue: "$4.12" },
    [TRX_ID]: { value: "$0.60", secondaryValue: "2.4 TRX", originalValue: "$4.12" },
  },
  savings: { [USDT_ID]: "$0.90", [TRX_ID]: "$3.52" },
};

const mockSelectOption = jest.fn();
const mockGoToPreviousStep = jest.fn();

const TRON_ACCOUNT = createMockAccount({ currency: getCryptoCurrencyById("tron") });

let mockSponsoredSend: {
  mainAccount: typeof TRON_ACCOUNT;
  shortfalls: SponsoredShortfalls;
  selectedFeeOptionId: string;
  providerName: string;
  offers: readonly SponsoredOffer[];
  feeOptionAmounts: FeeOptionAmounts | null;
  selectOption: jest.Mock;
};

jest.mock("../../../../context/SponsoredSendContext", () => ({
  useSponsoredSend: () => mockSponsoredSend,
}));

jest.mock("../../../../context/SendFlowContext", () => ({
  useSendFlowData: () => ({
    state: {
      account: {
        account: createMockAccount({ currency: createMockCurrency({ id: "tron" }) }),
        parentAccount: null,
      },
    },
  }),
}));

jest.mock("../../../../hooks/useSendFlowTrackingProperties", () => ({
  useSendFlowTrackingProperties: () => ({ flow: "send" }),
}));

jest.mock("../../../../context/SendFlowTrackingContext", () => ({
  useSendFlowTracking: () => ({ flowSessionId: "session-1" }),
}));

jest.mock("LLD/features/FlowWizard/FlowWizardContext", () => ({
  useFlowWizard: () => ({ navigation: { goToPreviousStep: mockGoToPreviousStep } }),
}));

jest.mock("~/renderer/hooks/useLocalizedUrls", () => ({
  useLocalizedUrl: () => "https://support.ledger.com/gas-sponsorship",
}));
jest.mock("~/renderer/linking", () => ({ openURL: jest.fn() }));
const mockedOpenURL = jest.mocked(openURL);

const findOption = (options: readonly FeePaymentOption[], id: string) =>
  options.find(option => option.id === id);
const findRegular = (options: readonly FeePaymentOption[]) => findOption(options, "standard");

describe("useFeePaymentViewModel", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers({ now: NOW });
    mockSponsoredSend = {
      mainAccount: TRON_ACCOUNT,
      shortfalls: {},
      selectedFeeOptionId: "standard",
      providerName: "Provider",
      offers: [usdtOffer(), trxOffer()],
      feeOptionAmounts: FEE_OPTION_AMOUNTS,
      selectOption: mockSelectOption,
    };
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  function pickAndConfirm(id: string) {
    const hook = renderHook(() => useFeePaymentViewModel());
    act(() => {
      hook.result.current.onSelect(id);
    });
    act(() => {
      hook.result.current.onConfirm();
    });
    return hook;
  }

  it("lists one row per offer, in list order, before Regular", () => {
    const { result } = renderHook(() => useFeePaymentViewModel());

    expect(result.current.options.map(option => option.id)).toEqual([USDT_ID, TRX_ID, "standard"]);
  });

  it("drops a withdrawn offer's row", () => {
    mockSponsoredSend.offers = [usdtOffer(), trxOffer({ state: "withdrawn", quote: null })];
    const { result } = renderHook(() => useFeePaymentViewModel());

    expect(result.current.options.map(option => option.id)).toEqual([USDT_ID, "standard"]);
  });

  it("marks the current fee option as selected", () => {
    const { result } = renderHook(() => useFeePaymentViewModel());

    expect(result.current.options.map(option => option.selected)).toEqual([false, false, true]);
  });

  it("labels each option with its provider and the currency it is paid in", () => {
    const { result } = renderHook(() => useFeePaymentViewModel());

    expect(findOption(result.current.options, USDT_ID)).toMatchObject({
      label: "Pay with Provider",
      paidInLabel: "Paid in USDT",
    });
    expect(findOption(result.current.options, TRX_ID)).toMatchObject({
      label: "Pay with Provider",
      paidInLabel: "Paid in TRX",
    });
    expect(findRegular(result.current.options)).toMatchObject({
      label: "Regular transfer",
      paidInLabel: "Paid in TRX",
    });
  });

  it("labels the Confirm button", () => {
    const { result } = renderHook(() => useFeePaymentViewModel());

    expect(result.current.confirmLabel).toBe("Confirm");
  });

  it("prices each option with its own fee and saving, striking Regular's price only on the sponsored ones", () => {
    const { result } = renderHook(() => useFeePaymentViewModel());

    expect(findOption(result.current.options, USDT_ID)).toMatchObject({
      fee: FEE_OPTION_AMOUNTS.options[USDT_ID],
      savings: "$0.90",
    });
    expect(findOption(result.current.options, TRX_ID)).toMatchObject({
      fee: FEE_OPTION_AMOUNTS.options[TRX_ID],
      savings: "$3.52",
    });
    expect(findRegular(result.current.options)).toMatchObject({
      fee: { value: "$4.12", secondaryValue: "2.32923 TRX", originalValue: null },
      savings: null,
    });
  });

  it("shows no fee on any option before a quote", () => {
    mockSponsoredSend.feeOptionAmounts = null;
    const { result } = renderHook(() => useFeePaymentViewModel());

    expect(result.current.options.map(option => option.fee)).toEqual([null, null, null]);
  });

  it("only marks a picked option, leaving the send untouched until Confirm", () => {
    const { result } = renderHook(() => useFeePaymentViewModel());

    act(() => {
      result.current.onSelect(TRX_ID);
    });

    expect(findOption(result.current.options, TRX_ID)?.selected).toBe(true);
    expect(findRegular(result.current.options)?.selected).toBe(false);
    expect(mockSelectOption).not.toHaveBeenCalled();
    expect(mockGoToPreviousStep).not.toHaveBeenCalled();
  });

  it.each([USDT_ID, TRX_ID])(
    "applies the picked option %s on Confirm, then returns to the previous step",
    id => {
      pickAndConfirm(id);

      expect(mockSelectOption).toHaveBeenCalledWith(id);
      expect(mockGoToPreviousStep).toHaveBeenCalledTimes(1);
    },
  );

  it("applies the picked Regular option on Confirm, then returns to the previous step", () => {
    mockSponsoredSend.selectedFeeOptionId = TRX_ID;

    pickAndConfirm("standard");

    expect(mockSelectOption).toHaveBeenCalledWith("standard");
    expect(mockGoToPreviousStep).toHaveBeenCalledTimes(1);
  });

  it("makes the current option the user's pick when Confirm keeps it", () => {
    mockSponsoredSend.selectedFeeOptionId = TRX_ID;
    const { result } = renderHook(() => useFeePaymentViewModel());

    act(() => {
      result.current.onConfirm();
    });

    expect(mockSelectOption).toHaveBeenCalledWith(TRX_ID);
    expect(mockGoToPreviousStep).toHaveBeenCalledTimes(1);
  });

  describe("the disclaimer", () => {
    const disclaimerFor = (ticker: string) =>
      `With Provider, a third-party energy provider, fees are paid in ${ticker}.`;

    it.each([
      ["Regular is committed", "standard", "USDT"],
      ["TRX is committed", TRX_ID, "TRX"],
    ])("names the committed or first offer's asset while %s", (_, selectedFeeOptionId, ticker) => {
      mockSponsoredSend.selectedFeeOptionId = selectedFeeOptionId;
      const { result } = renderHook(() => useFeePaymentViewModel());

      expect(result.current.disclaimer).toBe(disclaimerFor(ticker));
    });

    it("names the staged option's asset, even once it is withdrawn", () => {
      const { result, rerender } = renderHook(() => useFeePaymentViewModel());
      act(() => {
        result.current.onSelect(TRX_ID);
      });
      expect(result.current.disclaimer).toBe(disclaimerFor("TRX"));

      mockSponsoredSend.offers = [usdtOffer(), trxOffer({ state: "withdrawn", quote: null })];
      rerender();

      expect(result.current.disclaimer).toBe(disclaimerFor("TRX"));
    });

    it("names the committed offer's asset while Regular is staged", () => {
      mockSponsoredSend.selectedFeeOptionId = TRX_ID;
      const { result } = renderHook(() => useFeePaymentViewModel());
      act(() => {
        result.current.onSelect("standard");
      });

      expect(result.current.disclaimer).toBe(disclaimerFor("TRX"));
    });

    it("is left out when no offer is left", () => {
      mockSponsoredSend.offers = [usdtOffer({ state: "withdrawn", quote: null })];
      const { result } = renderHook(() => useFeePaymentViewModel());

      expect(result.current.disclaimer).toBeNull();
    });
  });

  it("opens the gas sponsorship article from Learn more", () => {
    const { result } = renderHook(() => useFeePaymentViewModel());

    expect(result.current.learnMoreLabel).toBe("Learn more");
    act(() => result.current.onLearnMore());

    expect(mockedOpenURL).toHaveBeenCalledWith("https://support.ledger.com/gas-sponsorship");
  });

  it("lets every option be picked while each can be paid", () => {
    const { result } = renderHook(() => useFeePaymentViewModel());

    expect(result.current.options.map(option => option.disabled)).toEqual([false, false, false]);
    expect(result.current.options.map(option => option.note)).toEqual([null, null, null]);
    expect(result.current.confirmDisabled).toBe(false);
  });

  it.each([
    [
      USDT_ID,
      "feeToken",
      "You don't have enough USDT to cover the amount and the Provider energy rental fee.",
    ],
    [TRX_ID, "native", "You don't have enough TRX to pay the network fees with Provider."],
  ] as const)(
    "disables only the option that can't be paid (%s), and says why",
    (id, lacks, note) => {
      mockSponsoredSend.shortfalls = { [id]: lacks };
      const { result } = renderHook(() => useFeePaymentViewModel());

      expect(findOption(result.current.options, id)).toMatchObject({ disabled: true, note });
      expect(result.current.options.filter(option => option.disabled)).toHaveLength(1);
    },
  );

  it("disables an expired offer without a note", () => {
    mockSponsoredSend.offers = [usdtOffer(), trxOffer({ state: "expired" })];
    const { result } = renderHook(() => useFeePaymentViewModel());

    expect(findOption(result.current.options, TRX_ID)).toMatchObject({
      disabled: true,
      note: null,
    });
  });

  it("disables an offer without a price, and says why", () => {
    mockSponsoredSend.offers = [usdtOffer(), trxOffer({ state: "unavailable" })];
    const { result } = renderHook(() => useFeePaymentViewModel());

    expect(findOption(result.current.options, TRX_ID)).toMatchObject({
      disabled: true,
      note: "We can't get a price for this fee option right now. Choose another one to continue.",
    });
  });

  it("ignores a pick of a disabled option", () => {
    mockSponsoredSend.shortfalls = { [USDT_ID]: "feeToken" };
    const { result } = renderHook(() => useFeePaymentViewModel());

    act(() => {
      result.current.onSelect(USDT_ID);
    });

    expect(findOption(result.current.options, USDT_ID)?.selected).toBe(false);
    expect(findRegular(result.current.options)?.selected).toBe(true);
  });

  it("blocks Confirm while the selected sponsored option can no longer be paid", () => {
    mockSponsoredSend.selectedFeeOptionId = USDT_ID;
    mockSponsoredSend.shortfalls = { [USDT_ID]: "feeToken" };
    const { result } = renderHook(() => useFeePaymentViewModel());

    act(() => {
      result.current.onConfirm();
    });

    expect(result.current.confirmDisabled).toBe(true);
    expect(mockGoToPreviousStep).not.toHaveBeenCalled();
  });

  it.each([
    ["withdrawn", trxOffer({ state: "withdrawn", quote: null })],
    ["expired", trxOffer({ state: "expired" })],
  ])("stays open, tracking nothing, when the staged option is %s by Confirm", (_, gone) => {
    const { result, rerender } = renderHook(() => useFeePaymentViewModel());
    act(() => {
      result.current.onSelect(TRX_ID);
    });

    mockSponsoredSend.offers = [usdtOffer(), gone];
    rerender();
    act(() => {
      result.current.onConfirm();
    });

    expect(result.current.confirmDisabled).toBe(true);
    expect(mockSelectOption).not.toHaveBeenCalled();
    expect(mockGoToPreviousStep).not.toHaveBeenCalled();
    expect(track).not.toHaveBeenCalled();
  });

  it("stays open when the staged quote expires after the last render", () => {
    const { result } = renderHook(() => useFeePaymentViewModel());
    act(() => {
      result.current.onSelect(TRX_ID);
    });

    jest.setSystemTime(NOW + 60_000);
    act(() => {
      result.current.onConfirm();
    });

    expect(mockSelectOption).not.toHaveBeenCalled();
    expect(mockGoToPreviousStep).not.toHaveBeenCalled();
    expect(track).not.toHaveBeenCalled();
  });

  it("tracks the fee option confirmed", () => {
    pickAndConfirm(TRX_ID);

    expect(track).toHaveBeenCalledWith("button_clicked", {
      button: "confirm",
      page: "step fee payment",
      fee_option: TRX_ID,
      flow_session_id: "session-1",
      flow: "send",
    });
  });

  it("tracks nothing when Confirm is blocked", () => {
    mockSponsoredSend.selectedFeeOptionId = USDT_ID;
    mockSponsoredSend.shortfalls = { [USDT_ID]: "feeToken" };
    const { result } = renderHook(() => useFeePaymentViewModel());

    act(() => {
      result.current.onConfirm();
    });

    expect(track).not.toHaveBeenCalled();
  });
});
