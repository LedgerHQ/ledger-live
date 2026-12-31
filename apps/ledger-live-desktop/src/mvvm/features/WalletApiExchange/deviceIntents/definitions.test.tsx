import React from "react";
import BigNumber from "bignumber.js";
import { EMPTY, lastValueFrom } from "rxjs";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import {
  DeviceManagementKitBuilder,
  DeviceModelId as DMKDeviceModelId,
} from "@ledgerhq/device-management-kit";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { track, trackPage } from "@shared/analytics";
import { startNewExchangeTransaction } from "@ledgerhq/live-common/exchange/platform/startExchange";
import { CompleteExchangeError, toExchangeError } from "@ledgerhq/live-common/exchange/error";
import { ExchangeType } from "@ledgerhq/live-common/wallet-api/handlers/types";
import {
  NonceStepError,
  PayloadStepError,
} from "@ledgerhq/live-common/wallet-api/Exchange/SwapError";
import type { SwapUiRequest } from "@ledgerhq/live-common/wallet-api/Exchange/uiRequests";
import { useDeviceBlocked } from "~/renderer/components/DeviceAction/DeviceBlocker";
import { openURL } from "~/renderer/linking";
import { http, HttpResponse, server } from "tests/server";
import { render, renderHook, screen, withFlagOverrides } from "tests/testSetup";
import {
  completeExchangeIntentLWDDefinition,
  ExchangeErrorContent,
  showExchangeErrorIntentLWDDefinition,
  startExchangeIntentLWDDefinition,
} from "./definitions";

jest.mock("@ledgerhq/live-common/exchange/platform/startExchange", () => ({
  startNewExchangeTransaction: jest.fn(),
}));
jest.mock("~/renderer/linking", () => ({ openURL: jest.fn() }));
jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  track: jest.fn(),
  trackPage: jest.fn(),
}));

const Complete = completeExchangeIntentLWDDefinition.component;
const Start = startExchangeIntentLWDDefinition.component;
const ShowError = showExchangeErrorIntentLWDDefinition.component;
const fromAccount = genAccount("exchange-source", { currency: getCryptoCurrencyById("bitcoin") });
const toAccount = genAccount("exchange-target", { currency: getCryptoCurrencyById("litecoin") });
const exchange = {
  fromAccount,
  fromCurrency: fromAccount.currency,
  fromParentAccount: null,
  toAccount,
  toCurrency: toAccount.currency,
  toParentAccount: null,
};
const request: SwapUiRequest = {
  provider: "changelly",
  exchangeType: ExchangeType.SWAP,
  exchange,
  transaction: {
    family: "bitcoin",
    amount: new BigNumber(100000000),
    recipient: "",
    useAllAmount: false,
    feesStrategy: "medium",
    feePerByte: new BigNumber(10),
    networkInfo: null,
    rbf: false,
    utxoStrategy: { strategy: 0, excludeUTXOs: [] },
  },
  amountExpectedTo: 200000000,
  feesStrategy: "medium",
  binaryPayload: "",
  signature: "",
};
const confirmation = {
  type: "awaiting-confirmation",
  deviceModelId: DeviceModelId.stax,
  exchangeType: ExchangeType.SWAP,
  provider: "changelly",
  estimatedFees: "1200",
  sponsored: true,
} as const;

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(startNewExchangeTransaction).mockResolvedValue("nonce");
});

async function start(provider: string, target = toAccount, modelId = DMKDeviceModelId.NANO_S) {
  const onResult = jest.fn();
  const dmk = new DeviceManagementKitBuilder().build();
  jest.spyOn(dmk, "getDeviceSessionState").mockReturnValue(EMPTY);
  const state = await lastValueFrom(
    startExchangeIntentLWDDefinition.job({
      deviceConnectionResult: {
        dmk,
        sessionId: "session",
        connectedDevice: {
          id: "device",
          sessionId: "session",
          name: "Ledger",
          type: "USB",
          transport: "NODE-HID",
          modelId,
        },
        compatDeviceId: "device",
        compatDeviceName: "Ledger",
        compatDeviceWired: true,
      },
      deviceExtractedContext: {
        currentAppName: "Exchange",
        currentAppVersion: "3.5.0",
        currentOsVersion: "2.0.0",
        osUpdateAvailable: false,
      },
      input: {
        provider,
        exchangeType: ExchangeType.SWAP,
        exchange: { ...exchange, toAccount: target, toCurrency: target.currency },
      },
      onResult,
    }),
  );
  expect(onResult).toHaveBeenCalledTimes(1);
  return { state, onResult };
}

describe("desktop exchange start", () => {
  it.each([
    ["LiFi", "LI.FI"],
    ["thorswap", "THORChain"],
  ])(
    "should reject %s before requesting a Nano S nonce and keep the reason after wrapping",
    async (provider, displayName) => {
      const { state, onResult } = await start(provider);
      expect(startNewExchangeTransaction).not.toHaveBeenCalled();
      if (state.type !== "error") throw new Error("Expected an incompatibility");
      expect(onResult).toHaveBeenCalledWith({
        status: "failed",
        error: state.error,
        device: expect.objectContaining({ modelId: DeviceModelId.nanoS }),
      });
      const onClose = jest.fn();
      const { user } = render(
        <ShowError
          jobState={{ type: "error", error: new NonceStepError(state.error) }}
          extraProps={{}}
          onClose={onClose}
        />,
      );
      expect(
        screen.getByText(`Ledger Nano S™ is not compatible with ${displayName}`),
      ).toBeVisible();
      await user.click(screen.getByRole("button", { name: "Swap with another provider" }));
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(track).toHaveBeenCalledWith(
        "button_clicked",
        expect.objectContaining({
          variant: "provider",
          provider: provider.toLowerCase(),
          sourceCurrency: "bitcoin",
          targetCurrency: "litecoin",
        }),
      );
    },
  );

  it("should show currency-specific guidance before requesting a Nano S nonce", async () => {
    const target = genAccount("exchange-ada", { currency: getCryptoCurrencyById("cardano") });
    const { state } = await start("changelly", target);
    expect(startNewExchangeTransaction).not.toHaveBeenCalled();
    if (state.type !== "error") throw new Error("Expected an incompatibility");
    render(<ExchangeErrorContent state={state} onClose={jest.fn()} />);
    expect(screen.getByText(/does not support swapping Cardano/)).toBeVisible();
  });

  it.each([
    ["changelly", DMKDeviceModelId.NANO_S],
    ["lifi", DMKDeviceModelId.NANO_SP],
  ] as const)("should delegate %s on %s to the nonce job", async (provider, model) => {
    const { state, onResult } = await start(provider, toAccount, model);
    expect(state).toEqual({ type: "nonce-ready", nonce: "nonce" });
    expect(startNewExchangeTransaction).toHaveBeenCalledTimes(1);
    expect(onResult).toHaveBeenCalledWith(
      expect.objectContaining({ status: "started", nonce: "nonce" }),
    );
  });

  it("should allow dismissal while waiting for the provider payload", () => {
    const { result } = renderHook(useDeviceBlocked);
    const { rerender } = render(
      <Start
        jobState={{ type: "starting", deviceModelId: DeviceModelId.stax }}
        extraProps={{}}
        onClose={jest.fn()}
      />,
    );
    expect(result.current).toBe(true);
    rerender(
      <Start
        jobState={{ type: "nonce-ready", nonce: "nonce" }}
        extraProps={{}}
        onClose={jest.fn()}
      />,
    );
    expect(result.current).toBe(false);
  });
});

describe("desktop exchange confirmation", () => {
  it("should show the original amounts and accounts with fees from the device job", () => {
    render(<Complete jobState={confirmation} extraProps={{ request }} onClose={jest.fn()} />, {
      initialState: withFlagOverrides({
        ptxSwapDetailedView: { enabled: true, params: { variant: "A" } },
      }),
    });
    expect(screen.getByTestId("wallet-api-exchange-confirm-prompt")).toBeVisible();
    expect(screen.getByText("Confirm Swap transaction")).toBeVisible();
    expect(screen.getByTestId("device-swap-summary")).toBeVisible();
    expect(screen.getByTestId("amountSent")).toHaveTextContent("1 BTC");
    expect(screen.getByTestId("amountReceived")).toHaveTextContent("2 LTC");
    expect(screen.getByTestId("fees")).toHaveTextContent("0.000012 BTC");
    expect(screen.getByTestId("sourceAccount")).toHaveTextContent("Bitcoin");
    expect(screen.getByTestId("targetAccount")).toHaveTextContent("Litecoin");
    expect(screen.getByTestId("provider")).toHaveTextContent("Changelly");
    expect(screen.getByText(/Changelly may need to perform additional verification/)).toBeVisible();
    expect(trackPage).toHaveBeenCalledWith(
      expect.objectContaining({
        category: "Swap",
        name: "ModalStep-summary",
        props: expect.objectContaining({ ptxSwapDetailedViewVariant: "ptxDrawerDetails" }),
      }),
      expect.anything(),
    );
  });

  it("should preserve KYC links and sponsorship without the detailed summary", async () => {
    server.use(http.get("*/v1/partners", () => HttpResponse.json([])));
    const { user } = render(
      <Complete jobState={confirmation} extraProps={{ request }} onClose={jest.fn()} />,
      {
        initialState: withFlagOverrides({
          ptxSwapDetailedView: { enabled: false, params: { variant: "B" } },
          ptxSwapLiveAppKycWarning: { enabled: true },
        }),
      },
    );
    expect(screen.queryByTestId("device-swap-summary")).toBeNull();
    expect(screen.getByTestId("swap-drawer-footer-terms")).toHaveTextContent("Blinklabs");
    await user.click(await screen.findByRole("link", { name: "AML/KYC policy" }));
    expect(openURL).toHaveBeenCalledWith("https://changelly.com/aml-kyc");
    expect(screen.getByRole("link", { name: "Terms of Use" })).toBeVisible();
    expect(screen.getByRole("link", { name: "customer support." })).toBeVisible();
  });

  it.each([
    ["nearintents", "Terms of use of SwapKit"],
    ["exodus", "Exodus's terms of use"],
  ])("should identify the terms for %s without a sponsorship notice", (provider, link) => {
    render(
      <Complete
        jobState={{ ...confirmation, provider, sponsored: false }}
        extraProps={{}}
        onClose={jest.fn()}
      />,
    );
    expect(screen.getByRole("link", { name: link })).toBeVisible();
    expect(screen.queryByText(/Blinklabs/)).toBeNull();
  });

  it("should use the CIC terms and KYC links when the warning is enabled", async () => {
    server.use(http.get("*/v1/partners", () => HttpResponse.json([])));
    render(
      <Complete
        jobState={{ ...confirmation, provider: "cic" }}
        extraProps={{}}
        onClose={jest.fn()}
      />,
      { initialState: withFlagOverrides({ ptxSwapLiveAppKycWarning: { enabled: true } }) },
    );
    expect(await screen.findByRole("link", { name: "AML/KYC policy" })).toBeVisible();
    expect(screen.getByTestId("swap-drawer-footer-terms")).toHaveTextContent("CIC may apply");
  });

  it.each([
    [ExchangeType.SELL, "Confirm transaction"],
    [ExchangeType.FUND, "Confirm Fund transaction"],
  ] as const)(
    "should present a dedicated prompt without swap terms for mode %s",
    (exchangeType, title) => {
      render(
        <Complete
          jobState={{ ...confirmation, exchangeType }}
          extraProps={{}}
          onClose={jest.fn()}
        />,
      );
      expect(screen.getByText(title)).toBeVisible();
      expect(screen.queryByTestId("swap-drawer-footer-terms")).toBeNull();
    },
  );

  it("should release the blocker and offer only Close after refusal", async () => {
    const { result } = renderHook(useDeviceBlocked);
    const onClose = jest.fn();
    const { rerender, user } = render(
      <Complete jobState={confirmation} extraProps={{ request }} onClose={onClose} />,
    );
    expect(result.current).toBe(true);
    rerender(<Complete jobState={{ type: "confirmed" }} extraProps={{}} onClose={onClose} />);
    expect(screen.getByTestId("wallet-api-exchange-loading")).toBeVisible();
    expect(result.current).toBe(true);
    rerender(<Complete jobState={{ type: "refused" }} extraProps={{}} onClose={onClose} />);
    expect(result.current).toBe(false);
    expect(screen.getByText("Operation rejected on device")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("button", { name: "Retry" })).toBeNull();
  });
});

describe("desktop exchange error", () => {
  it("should show the generic transaction error for an unrecognized failure", () => {
    render(
      <ShowError
        jobState={{ type: "error", error: new Error() }}
        extraProps={{}}
        onClose={jest.fn()}
      />,
    );
    expect(screen.getByText("Something went wrong")).toBeVisible();
    expect(screen.getByText("Transaction failed. Please try again.")).toBeVisible();
  });

  it("should show the backend reason and support details without tracking them", async () => {
    const cause = Object.assign(new Error(), {
      messageKey: "WRONG_OR_EXPIRED_RATE_ID",
      address: "private",
    });
    const error = new PayloadStepError(cause, "ref-123");
    const onClose = jest.fn();
    const { user } = render(
      <ExchangeErrorContent state={{ type: "error", error }} onClose={onClose} />,
    );
    expect(screen.getByText("Rate Expired")).toBeVisible();
    expect(screen.getByText("Code: swap002")).toBeVisible();
    expect(screen.getByText("Reference ID: ref-123")).toBeVisible();
    expect(JSON.stringify(jest.mocked(trackPage).mock.calls)).not.toMatch(/private|ref-123/);
    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("should distinguish signature failure from a refusal", () => {
    const error = new CompleteExchangeError("CHECK_TRANSACTION_SIGNATURE", "signVerificationFail");
    render(<ShowError jobState={{ type: "error", error }} extraProps={{}} onClose={jest.fn()} />);
    expect(screen.getByText("The provider’s signature could not be verified")).toBeVisible();
    expect(
      screen.getByText("Something went wrong. Please retry or contact Ledger Support."),
    ).toBeVisible();
    expect(screen.queryByRole("button", { name: "Retry" })).toBeNull();
    expect(trackPage).toHaveBeenCalledWith(
      expect.objectContaining({
        props: expect.objectContaining({ step: error.step, title: error.title }),
      }),
      expect.anything(),
    );
  });

  it("should preserve the reason from a serialized exchange error", () => {
    const error = toExchangeError({
      name: "SwapError",
      message: "untranslated backend response",
      cause: {
        swapCode: "swap002",
        response: { data: { error: { messageKey: "SWAP_QUOTE_LOW_LIQUIDITY" } } },
      },
    });
    render(<ExchangeErrorContent state={{ type: "error", error }} onClose={jest.fn()} />);
    expect(screen.getByText("Partner unavailable")).toBeVisible();
    expect(screen.getByText("Code: swap002")).toBeVisible();
    expect(screen.queryByText("untranslated backend response")).toBeNull();
  });
});
