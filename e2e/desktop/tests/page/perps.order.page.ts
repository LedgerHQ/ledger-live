import { expect } from "@playwright/test";
import { step } from "tests/misc/reporters/step";
import { WebViewAppPage } from "tests/page/webViewApp.page";
import { TIMEOUT } from "@ledgerhq/live-e2e-shared/timeouts";
import type {
  PerpsMarketGroup,
  PerpsOrderSide,
  ProviderPosition,
} from "@ledgerhq/live-e2e-shared/perps/perpsMarkets";

type AutoCloseOffsets = { takeProfit: string; stopLoss: string };

// Quick options are price offsets, not ROE.
const AUTO_CLOSE_OFFSETS = {
  long: { takeProfit: "+10%", stopLoss: "-5%" },
  short: { takeProfit: "-5%", stopLoss: "+5%" },
} satisfies Record<PerpsOrderSide, AutoCloseOffsets>;

const MIN_ORDER_NOTIONAL_USD = 12;
const MARGIN_TOLERANCE_USD = 0.5;

const usdAmount = /\$([\d,.]+)/;

const offsetToFactor = (offset: string) => 1 + Number.parseFloat(offset) / 100;

const parseAmount = (text: string) => Number.parseFloat(text.replaceAll(",", ""));

// NaN until the element shows an amount, so polls wait.
const readUsdAmount = (text: string) => parseAmount(usdAmount.exec(text)?.[1] ?? "");

export class PerpsOrderPage extends WebViewAppPage {
  protected readonly webviewIdentifier = "perps";

  private readonly orderWidgetTestId = "desktop-order-widget";
  private readonly amountInputTestId = "desktop-amount-input";
  private readonly leverageButtonTestId = "configure-leverage-button";
  private readonly confirmLeverageTestId = "confirm-leverage-button";
  private readonly openPositionButtonTestId = "open-position-button";
  private readonly statusDialogTitleTestId = "status-dialog-title";
  private readonly statusDialogContinueTestId = "status-dialog-primary-button";
  private readonly closePositionButtonTestId = "close-position-button";
  private readonly closeConfirmButtonTestId = "close-position-confirm-button";
  private readonly closeRecapCtaTestId = "close-position-recap-dialog-cta";
  private readonly closeMaxTestId = "quick-amount-picker-Max";
  private readonly autoCloseSubmitTestId = "desktop-order-configure-auto-close-submit";
  private readonly configureSubmitTestId = "configure-order-submit-button";
  private readonly orderAutoCloseButtonTestId = "order-autoclose-button";
  private readonly orderAutoCloseTakeProfitTestId = "order-autoclose-tp-value";
  private readonly orderAutoCloseStopLossTestId = "order-autoclose-sl-value";
  private readonly autoCloseSectionTestIds = {
    "Take profit": "autoclose-take-profit",
    "Stop loss": "autoclose-stop-loss",
  };
  private readonly positionLeverageTestId = "position-leverage-value";
  private readonly positionMarginTestId = "position-margin-value";
  private readonly positionAutoCloseTakeProfitTestId = "position-autoclose-tp-value";
  private readonly positionAutoCloseStopLossTestId = "position-autoclose-sl-value";

  @step("Open the first market without a position")
  async openFirstMarketWithoutPosition(market: PerpsMarketGroup, positions: ProviderPosition[]) {
    const webview = await this.getWebView();
    const markets = webview.getByTestId(market.marketTestId);
    await expect(markets.first()).toBeVisible();
    const listed = await markets.evaluateAll(items => items.map(item => item.dataset.testid ?? ""));
    const busy = new Set(positions.map(({ symbol }) => `market-item-${symbol}`));
    const free = listed.find(testId => !busy.has(testId));
    if (!free) throw new Error(`Every listed ${market.label} market already holds a position`);
    await webview.getByTestId(free).click();
    await expect(
      webview.getByTestId(this.orderWidgetTestId),
      "The order form is hidden although the provider reports no position here",
    ).toBeVisible();
  }

  @step("Open the $0 position from the position list")
  async openPositionFromList(symbol: string) {
    const webview = await this.getWebView();
    await webview.getByTestId(`position-row-${symbol}`).click();
    await expect(webview.getByTestId(this.closePositionButtonTestId)).toBeVisible();
  }

  @step("Select the $0 order side")
  async selectSide(side: PerpsOrderSide) {
    const webview = await this.getWebView();
    await webview.getByTestId(`order-tab-${side}`).click();
  }

  @step("Enter the order margin of $0 USD")
  async enterMargin(amountUsd: number) {
    const webview = await this.getWebView();
    const orderWidget = webview.getByTestId(this.orderWidgetTestId);
    await orderWidget.getByTestId(this.amountInputTestId).fill(String(amountUsd));
    await expect(orderWidget.getByTestId(this.openPositionButtonTestId)).toBeEnabled();
  }

  @step("Set the order leverage to $0")
  async setLeverage(leverage: number) {
    const webview = await this.getWebView();
    await webview.getByTestId(this.leverageButtonTestId).click();
    await webview.getByTestId(`slider-${leverage}`).click();
    await webview.getByTestId(this.confirmLeverageTestId).click();
  }

  @step("Verify the order leverage is $0")
  async expectLeverage(leverage: number) {
    const webview = await this.getWebView();
    await expect(webview.getByTestId(this.leverageButtonTestId)).toContainText(`${leverage}x`);
  }

  @step("Set the Take profit and Stop loss of a $0 order")
  async setAutoClose(side: PerpsOrderSide) {
    const webview = await this.getWebView();
    const offsets = AUTO_CLOSE_OFFSETS[side];
    await webview.getByTestId(this.orderAutoCloseButtonTestId).click();
    await this.pickAutoCloseOffset("Take profit", offsets.takeProfit);
    await this.pickAutoCloseOffset("Stop loss", offsets.stopLoss);
    await webview.getByTestId(this.autoCloseSubmitTestId).click();
  }

  @step("Verify the order shows the Take profit and Stop loss")
  async expectAutoCloseSet() {
    const webview = await this.getWebView();
    const orderWidget = webview.getByTestId(this.orderWidgetTestId);
    await expect(orderWidget.getByTestId(this.orderAutoCloseTakeProfitTestId)).toHaveText(
      usdAmount,
    );
    await expect(orderWidget.getByTestId(this.orderAutoCloseStopLossTestId)).toHaveText(usdAmount);
  }

  @step("Click Open position")
  async clickOpenPosition() {
    const webview = await this.getWebView();
    await webview
      .getByTestId(this.orderWidgetTestId)
      .getByTestId(this.openPositionButtonTestId)
      .click();
  }

  @step("Verify the order was placed")
  async expectOrderPlaced() {
    const webview = await this.getWebView();
    await expect(webview.getByTestId(this.statusDialogTitleTestId)).toBeVisible({
      timeout: TIMEOUT.xxlarge,
    });
  }

  @step("Continue after the order was placed")
  async clickContinueAfterOrderPlaced() {
    const webview = await this.getWebView();
    await webview.getByTestId(this.statusDialogContinueTestId).click();
  }

  @step("Verify the opened position")
  async expectOpenedPosition({
    side,
    leverage,
    marginUsd,
  }: {
    side: PerpsOrderSide;
    leverage: number;
    marginUsd: number;
  }) {
    const webview = await this.getWebView();
    await expect(webview.getByTestId(this.closePositionButtonTestId)).toHaveText(
      new RegExp(`^Close ${side}$`, "i"),
      { timeout: TIMEOUT.xxlarge },
    );
    await expect(webview.getByTestId(this.positionLeverageTestId)).toHaveText(`${leverage}x`);
    const margin = webview.getByTestId(this.positionMarginTestId);
    const shownMargin = async () => readUsdAmount(await margin.innerText());
    // The exchange rounds the size down, lowering the margin.
    await expect.poll(shownMargin).toBeGreaterThanOrEqual(MIN_ORDER_NOTIONAL_USD / leverage);
    await expect.poll(shownMargin).toBeLessThanOrEqual(marginUsd + MARGIN_TOLERANCE_USD);
    await this.expectPositionAutoClose(side);
  }

  @step("Verify the position is closed")
  async expectPositionClosed() {
    const webview = await this.getWebView();
    await expect(webview.getByTestId(this.closePositionButtonTestId)).toBeHidden({
      timeout: TIMEOUT.xxlarge,
    });
  }

  @step("Start closing the full position")
  async startClosePosition() {
    const webview = await this.getWebView();
    await webview.getByTestId(this.closePositionButtonTestId).click();
    await webview.getByTestId(this.closeMaxTestId).click();
    await webview.getByTestId(this.closeConfirmButtonTestId).click();
  }

  @step("Verify the position close recap")
  async expectCloseRecap() {
    const webview = await this.getWebView();
    await expect(webview.getByTestId(this.closeRecapCtaTestId)).toBeVisible({
      timeout: TIMEOUT.xxlarge,
    });
  }

  @step("Click Trade again on the position close recap")
  async clickTradeAgainOnCloseRecap() {
    const webview = await this.getWebView();
    await webview.getByTestId(this.closeRecapCtaTestId).click();
  }

  private async expectPositionAutoClose(side: PerpsOrderSide) {
    const webview = await this.getWebView();
    const takeProfit = webview.getByTestId(this.positionAutoCloseTakeProfitTestId);
    const stopLoss = webview.getByTestId(this.positionAutoCloseStopLossTestId);
    await expect(takeProfit).toHaveText(usdAmount);
    await expect(stopLoss).toHaveText(usdAmount);
    const offsets = AUTO_CLOSE_OFFSETS[side];
    const expectedRatio = offsetToFactor(offsets.takeProfit) / offsetToFactor(offsets.stopLoss);
    const shownRatio =
      readUsdAmount(await takeProfit.innerText()) / readUsdAmount(await stopLoss.innerText());
    expect(shownRatio).toBeCloseTo(expectedRatio, 2);
  }

  private async pickAutoCloseOffset(title: "Take profit" | "Stop loss", offset: string) {
    const webview = await this.getWebView();
    await webview.getByTestId(this.autoCloseSectionTestIds[title]).click();
    await webview.getByTestId(`quick-amount-picker-${offset}`).click();
    await webview.getByTestId(this.configureSubmitTestId).click();
  }
}
