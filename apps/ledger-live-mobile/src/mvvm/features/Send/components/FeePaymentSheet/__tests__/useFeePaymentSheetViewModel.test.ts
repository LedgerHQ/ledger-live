import { track } from "@shared/analytics";
import { act, renderHook } from "@testing-library/react-native";
import { Linking } from "react-native";
import BigNumber from "bignumber.js";
import type { TokenAccount } from "@ledgerhq/types-live";
import type {
  FeeOptionAmounts,
  FeePaymentOption,
} from "@ledgerhq/live-common/flows/send/sponsored/types";
import type { SponsoredShortfalls } from "@ledgerhq/live-common/flows/send/sponsored/offerAffordability";
import type { SponsoredOffer } from "@ledgerhq/live-common/flows/send/sponsored/useSponsoredFeeQuote";
import { useFeePaymentSheetViewModel } from "../useFeePaymentSheetViewModel";

const USDT_ID = "tronify";
const TRX_ID = "tronify-trx";
const NOW = 1_000_000;

const USDT_FEE_ASSET = {
  type: "trc20",
  assetReference: "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t",
  unit: { name: "Tether USD", code: "USDT", magnitude: 6 },
} as const;
const TRX_FEE_ASSET = { type: "native", unit: { name: "TRX", code: "TRX", magnitude: 6 } } as const;
const tokenAccount = (spendable: number) =>
  ({
    id: "usdt",
    type: "TokenAccount",
    spendableBalance: new BigNumber(spendable),
    pendingOperations: [],
  }) as unknown as TokenAccount;

const usdtOffer = (overrides: Partial<SponsoredOffer> = {}): SponsoredOffer => ({
  id: USDT_ID,
  feeAsset: USDT_FEE_ASSET,
  quote: {
    feeAsset: USDT_FEE_ASSET,
    value: 3_223_240n,
    originalValue: 2_329_230n,
    networkFees: { rentPayment: 0n, transfer: 0n },
    topUp: { total: 0n, forPayment: 0n },
  },
  quotedAt: NOW,
  state: "live",
  feeTokenAccount: tokenAccount(10_000_000),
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
const onDone = jest.fn();

let mockSponsoredSend: {
  mainAccount: { currency: { ticker: string } } | null;
  shortfalls: SponsoredShortfalls;
  selectedFeeOptionId: string;
  providerName: string;
  offers: readonly SponsoredOffer[];
  feeOptionAmounts: FeeOptionAmounts | null;
  selectOption: jest.Mock;
};

jest.mock("../../../context/SponsoredSendContext", () => ({
  useSponsoredSend: () => mockSponsoredSend,
}));
jest.mock("../../../context/SendFlowTrackingContext", () => ({
  useSendFlowTracking: () => ({ flowSessionId: "session-1" }),
}));
jest.mock("../../../hooks/useSendFlowTrackingProperties", () => ({
  useSendFlowTrackingProperties: () => ({ flow: "send" }),
}));
jest.mock("LLM/hooks/useLocalizedUrls", () => ({
  useLocalizedUrl: () => "https://support.ledger.com/gas-sponsorship",
}));

const mockedTrack = jest.mocked(track);
const mockedOpenURL = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);

const findOption = (options: readonly FeePaymentOption[], id: string) =>
  options.find(option => option.id === id);
const findRegular = (options: readonly FeePaymentOption[]) => findOption(options, "standard");

const render = () => renderHook(() => useFeePaymentSheetViewModel({ onDone }));

const disclaimerFor = (ticker: string) =>
  `With Provider, a third-party energy provider, fees are paid in ${ticker}.`;

describe("useFeePaymentSheetViewModel", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers({ now: NOW });
    mockSponsoredSend = {
      mainAccount: { currency: { ticker: "TRX" } },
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

  it("lists one row per offer before Regular, with the current pick selected", () => {
    const { result } = render();

    expect(result.current.options.map(option => [option.id, option.selected])).toEqual([
      [USDT_ID, false],
      [TRX_ID, false],
      ["standard", true],
    ]);
  });

  it("labels each option with its provider and the currency it is paid in", () => {
    const { result } = render();

    expect(result.current.title).toBe("Select fee payment");
    expect(result.current.confirmLabel).toBe("Confirm");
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

  it("prices each option with its own fee and saving, striking Regular's price only on the sponsored ones", () => {
    const { result } = render();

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
    const { result } = render();

    expect(result.current.options.map(option => option.fee)).toEqual([null, null, null]);
  });

  it("discloses the third-party provider and links to the gas sponsorship article", () => {
    const { result } = render();

    expect(result.current.disclaimer).toBe(disclaimerFor("USDT"));
    expect(result.current.learnMoreLabel).toBe("Learn more");

    act(() => result.current.onLearnMore());

    expect(mockedOpenURL).toHaveBeenCalledWith("https://support.ledger.com/gas-sponsorship");
  });

  it("names the staged option's asset in the disclaimer, even once it is withdrawn", () => {
    const { result, rerender } = render();
    act(() => result.current.onSelect(TRX_ID));

    mockSponsoredSend.offers = [usdtOffer(), trxOffer({ state: "withdrawn", quote: null })];
    rerender({});

    expect(result.current.disclaimer).toBe(disclaimerFor("TRX"));
  });

  it("leaves the disclaimer out when no offer is left", () => {
    mockSponsoredSend.offers = [usdtOffer({ state: "withdrawn", quote: null })];
    const { result } = render();

    expect(result.current.disclaimer).toBeNull();
  });

  it("only marks a picked option, leaving the send untouched until Confirm", () => {
    const { result } = render();

    act(() => result.current.onSelect(TRX_ID));

    expect(findOption(result.current.options, TRX_ID)?.selected).toBe(true);
    expect(mockSelectOption).not.toHaveBeenCalled();
    expect(onDone).not.toHaveBeenCalled();
  });

  it.each([USDT_ID, TRX_ID])(
    "applies the picked option %s on Confirm, tracks it, then closes",
    id => {
      const { result } = render();

      act(() => result.current.onSelect(id));
      act(() => result.current.onConfirm());

      expect(mockSelectOption).toHaveBeenCalledWith(id);
      expect(onDone).toHaveBeenCalledTimes(1);
      expect(mockedTrack).toHaveBeenCalledWith("button_clicked", {
        button: "confirm",
        page: "step fee payment",
        fee_option: id,
        flow_session_id: "session-1",
        flow: "send",
      });
    },
  );

  it("applies the picked Regular option on Confirm, then closes", () => {
    mockSponsoredSend.selectedFeeOptionId = TRX_ID;
    const { result } = render();

    act(() => result.current.onSelect("standard"));
    act(() => result.current.onConfirm());

    expect(mockSelectOption).toHaveBeenCalledWith("standard");
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("makes the current option the user's pick when Confirm keeps it", () => {
    mockSponsoredSend.selectedFeeOptionId = TRX_ID;
    const { result } = render();

    act(() => result.current.onConfirm());

    expect(mockSelectOption).toHaveBeenCalledWith(TRX_ID);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("lets every option be picked while each can be paid", () => {
    const { result } = render();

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
      const { result } = render();

      expect(findOption(result.current.options, id)).toMatchObject({ disabled: true, note });
      expect(result.current.options.filter(option => option.disabled)).toHaveLength(1);
    },
  );

  it("ignores a pick of a disabled option", () => {
    mockSponsoredSend.shortfalls = { [USDT_ID]: "feeToken" };
    const { result } = render();

    act(() => result.current.onSelect(USDT_ID));

    expect(findOption(result.current.options, USDT_ID)?.selected).toBe(false);
    expect(findRegular(result.current.options)?.selected).toBe(true);
  });

  it("starts from the current pick again once the sheet closes unconfirmed", () => {
    const { result } = render();
    act(() => result.current.onSelect(TRX_ID));

    act(() => result.current.onClose());

    expect(findOption(result.current.options, TRX_ID)?.selected).toBe(false);
    expect(findRegular(result.current.options)?.selected).toBe(true);
  });

  it("blocks Confirm while the selected sponsored option can no longer be paid", () => {
    mockSponsoredSend.selectedFeeOptionId = USDT_ID;
    mockSponsoredSend.shortfalls = { [USDT_ID]: "feeToken" };
    const { result } = render();

    act(() => result.current.onConfirm());

    expect(result.current.confirmDisabled).toBe(true);
    expect(onDone).not.toHaveBeenCalled();
    expect(mockedTrack).not.toHaveBeenCalled();
  });

  it("disables an offer without a price, and says why", () => {
    mockSponsoredSend.offers = [usdtOffer(), trxOffer({ state: "unavailable" })];
    const { result } = render();

    expect(result.current.options.find(option => option.id === TRX_ID)).toMatchObject({
      disabled: true,
      note: "We can't get a price for this fee option right now. Choose another one to continue.",
    });
  });

  it.each([
    ["withdrawn", trxOffer({ state: "withdrawn", quote: null })],
    ["expired", trxOffer({ state: "expired" })],
  ])("stays open, tracking nothing, when the staged option is %s by Confirm", (_, gone) => {
    const { result, rerender } = render();
    act(() => result.current.onSelect(TRX_ID));

    mockSponsoredSend.offers = [usdtOffer(), gone];
    rerender({});
    act(() => result.current.onConfirm());

    expect(mockSelectOption).not.toHaveBeenCalled();
    expect(onDone).not.toHaveBeenCalled();
    expect(mockedTrack).not.toHaveBeenCalled();
  });

  it("stays open when the staged quote expires after the last render", () => {
    const { result } = render();
    act(() => result.current.onSelect(TRX_ID));

    jest.setSystemTime(NOW + 60_000);
    act(() => result.current.onConfirm());

    expect(mockSelectOption).not.toHaveBeenCalled();
    expect(onDone).not.toHaveBeenCalled();
    expect(mockedTrack).not.toHaveBeenCalled();
  });
});
