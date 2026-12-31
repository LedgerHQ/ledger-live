import { step } from "tests/misc/reporters/step";
import { Currency } from "@ledgerhq/live-e2e-shared/enum/Currency";
import { Dialog } from "tests/component/dialog.component";
import { expect } from "@playwright/test";

export class ModularAssetDialog extends Dialog {
  private searchInputTestId = "modular-asset-dialog-search-input";
  private assetItemTestId = "asset-item-ticker-";
  private modularAssetSelectorContainer = this.page.getByTestId(
    "modular-dialog-screen-ASSET_SELECTION",
  );
  private searchInput = this.page.getByTestId(this.searchInputTestId);
  private assetListContainer = this.page.getByTestId("asset-selector-list-container");
  private assetItemRow = (ticker: string) =>
    this.page.getByTestId(`${this.assetItemTestId}${ticker.toLowerCase()}`);

  @step("Wait for dialog to be visible")
  async waitForDialogToBeVisible() {
    await expect(this.content).toBeVisible();
    await this.dialogOverlay.waitFor({ state: "attached" });
  }

  @step("Verify the asset selection is shown")
  async checkAssetSelectionVisible() {
    await expect(this.modularAssetSelectorContainer).toBeVisible();
  }

  @step("Validate asset dialog elements")
  async validateAssetDialogItems() {
    await this.waitForDialogToBeVisible();
    await expect(this.modularAssetSelectorContainer).toBeVisible();
    await expect(this.searchInput).toBeVisible();
    await expect(this.closeButton).toBeVisible();
    await expect(this.assetListContainer).toBeVisible();
  }

  @step("Select asset by ticker")
  async selectAssetByTicker(currency: Currency, searchTerm: string = currency.ticker) {
    await expect(this.searchInput).toBeVisible();
    await this.searchInput.fill(searchTerm);
    const row = this.assetItemRow(currency.ticker).first();
    await expect(row).toBeVisible();
    await this.assetListContainer.hover();
    await this.page.mouse.wheel(0, 1);
    await row.click();
  }

  @step("Check asset $0 amount is masked in discreet mode")
  async checkAssetAmountIsDiscreet(ticker: string) {
    await expect(this.searchInput).toBeVisible();
    await this.searchInput.fill(ticker);

    const row = this.assetItemRow(ticker).first();
    await expect(row).toBeVisible();
    await this.softExpect(async soft => {
      await soft(row).toContainText("$***");
      await soft(row).toContainText(new RegExp(String.raw`\*\*\*\s+${ticker}`, "i"));
    });
  }

  @step("Check listed asset amounts are masked in discreet mode")
  async checkAssetAmountsAreDiscreet(tickers: string[]) {
    for (const ticker of tickers) {
      await this.checkAssetAmountIsDiscreet(ticker);
    }
  }
}
