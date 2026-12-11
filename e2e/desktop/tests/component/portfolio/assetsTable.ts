import { expect, Locator } from "@playwright/test";
import { Currency } from "@ledgerhq/live-e2e-shared/enum/Currency";
import { TIMEOUT } from "@ledgerhq/live-e2e-shared/timeouts";
import { sanitizeAssetNameForTestId } from "@features/platform-assets-table/test-id";
import { step } from "tests/misc/reporters/step";
import { softExpect } from "tests/utils/softExpect";

export class AssetsTable {
  readonly root: Locator;
  readonly rows: Locator;

  constructor(parentLocator: Locator) {
    this.root = parentLocator;
    this.rows = parentLocator.locator("tbody tr");
  }

  private getCurrencyTestIdSuffix(currency: Currency): string {
    return sanitizeAssetNameForTestId(`${currency.name}-${currency.id}`);
  }

  private assetByCurrency(currency: Currency): Locator {
    return this.root.getByTestId(`w40-asset-row-${this.getCurrencyTestIdSuffix(currency)}`);
  }

  private assetValueByCurrency(currency: Currency): Locator {
    return this.root.getByTestId(`w40-asset-row-value-${this.getCurrencyTestIdSuffix(currency)}`);
  }

  // One synthetic row per asset spans networks and has no single Currency id, so match by name.
  private rowsByName(assetName: string): Locator {
    return this.rows.filter({ hasText: assetName });
  }

  @step("Click aggregated asset $0")
  async clickAssetByName(assetName: string) {
    await this.rowsByName(assetName).first().click();
  }

  @step("Expect a single aggregated row for $0")
  async expectSingleRowByName(assetName: string) {
    await expect(this.rowsByName(assetName)).toHaveCount(1);
  }

  @step("Click asset $0")
  async clickAsset(currency: Currency) {
    await this.assetByCurrency(currency).click();
  }

  @step("Expect asset $0 to be visible")
  async expectAssetVisible(currency: Currency) {
    await expect(this.assetByCurrency(currency)).toBeVisible();
  }

  @step("Expect asset $0 value to be $1")
  async expectAssetValueToBe(currency: Currency, value: string) {
    await expect(this.assetValueByCurrency(currency)).toContainText(value);
  }

  @step("Expect asset $0 value not to be $1")
  async expectAssetValueNotToBe(currency: Currency, value: string) {
    await expect(this.assetValueByCurrency(currency)).toBeVisible();
    await expect(this.assetValueByCurrency(currency)).not.toContainText(value);
  }

  @step("Expect number of rows to be $0")
  async expectNumberOfRows(numberOfRows: number) {
    await softExpect(
      {
        page: this.root.page(),
        assertion: async soft => {
          await soft(this.rows).toHaveCount(numberOfRows);
        },
      },
      { timeout: TIMEOUT.large },
    );
  }

  @step("Expect assets to be visible")
  async expectAssetsVisible(currencies: Currency[]) {
    await softExpect(
      {
        page: this.root.page(),
        assertion: async soft => {
          await Promise.all(
            currencies.map(currency => soft(this.assetByCurrency(currency)).toBeVisible()),
          );
        },
      },
      { timeout: TIMEOUT.large },
    );
  }
}
