import { AppPage } from "tests/page/abstractClasses";
import { step } from "tests/misc/reporters/step";
import { expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import * as path from "node:path";
import { FileUtils } from "tests/utils/fileUtils";
import { INTERVAL, TIMEOUT } from "@ledgerhq/live-e2e-shared/timeouts";

/** Values read from a history row before opening the operation drawer (must match drawer content). */
export type ClickedHistoryOperationSnapshot = {
  readonly typeLabel: string;
  /** Fiat countervalue as shown in the history "Value" column; matches drawer `operation-amount`. */
  readonly fiatAmountText: string;
  readonly operationId: string;
};

export class HistoryPage extends AppPage {
  // The CSV filename embeds the Playwright test id so that parallel workers and retries
  // never share the same path (see https://playwright.dev/docs/api/class-testinfo#test-info-test-id).
  // Keep this in sync with the path injected via `PLAYWRIGHT_EXPORT_CSV_PATH` in the e2e fixture.
  private static csvFilename(testId: string) {
    return `ledgerwallet-operations-${testId}.csv`;
  }
  private static exportSourcePath(testId: string) {
    return path.resolve(`./${HistoryPage.csvFilename(testId)}`);
  }
  private static exportArtifactPath(testId: string) {
    return path.resolve(__dirname, "../artifacts", HistoryPage.csvFilename(testId));
  }

  private readonly historyButton = this.page.getByTestId("topbar-action-button-history");
  private readonly historyPage = this.page.getByTestId("history-page");

  private readonly columnType = this.page.getByTestId("history-column-type");
  private readonly columnAddress = this.page.getByTestId("history-column-address");
  private readonly columnAmount = this.page.getByTestId("history-column-amount");
  private readonly columnValue = this.page.getByTestId("history-column-value");

  private readonly operationAddressTestId = "history-operation-address";
  private readonly operationAmountTestId = "history-operation-amount";

  private readonly operationRows = this.page.locator(`[data-testid^='history-operation-row-']`);
  private readonly operationType = this.page.getByTestId("history-operation-type");
  private readonly historyScrollContainer = this.page
    .getByTestId("history-table-body")
    .locator("..");

  private readonly actionsMenuButton = this.page.getByTestId("history-actions-menu-button");
  private readonly exportCsvButton = this.page.getByTestId("history-export-csv-button");
  private readonly exportDialog = this.page.getByTestId("history-export-dialog");
  private readonly exportFirstAccount = this.exportDialog.getByRole("checkbox").first();
  private readonly exportCsvConfirm = this.page.getByTestId("history-export-csv-confirm");
  private readonly exportSuccessTitle = this.page.getByTestId("history-export-success-title");
  private readonly exportDoneButton = this.page.getByRole("button", { name: /^done$/i });

  private readonly cryptoHistoryTab = this.page.getByTestId("history-tab-crypto");
  private readonly cardHistoryTab = this.page.getByTestId("history-tab-card");
  private readonly cardHistoryList = this.page.getByTestId("card-history-table");
  private readonly cardHistoryRows = this.page.locator("[data-testid^='card-history-row-']");
  private readonly cardTransactionDetail = this.page.getByTestId("card-transaction-detail");
  private readonly cardTransactionDetailAmount = this.page.getByTestId(
    "card-transaction-detail-row-amount",
  );
  private readonly cardTransactionDetailStatus = this.page.getByTestId(
    "card-transaction-detail-row-status",
  );

  private async expectFirstHistoryRowRenders(options: {
    typeLabel: "Received" | "Sent";
    /** English UI (`history.address.from` / `to`) — default e2e fixture uses `en-US`. */
    addressPrefix: "From" | "To";
    amountSign: "+" | "-";
  }) {
    const { typeLabel, addressPrefix, amountSign } = options;
    const row = this.operationRows
      .filter({ has: this.operationType.filter({ hasText: typeLabel }) })
      .first();

    await expect(this.operationRows.first()).toBeVisible();
    await this.historyScrollContainer.evaluate(node => node.scrollTo(0, 0));
    await expect
      .poll(
        async () => {
          if (await row.isVisible()) return true;
          await this.historyScrollContainer.evaluate(node => node.scrollBy(0, node.clientHeight));
          return false;
        },
        {
          intervals: [INTERVAL.tick],
          message: `No "${typeLabel}" operation row rendered in the virtualized history list`,
        },
      )
      .toBe(true);

    const addressCell = row.getByTestId(this.operationAddressTestId);
    const amountCell = row.getByTestId(this.operationAmountTestId);
    await this.softExpect(async soft => {
      await soft(addressCell).toHaveText(new RegExp(String.raw`${addressPrefix}\s*\S`, "i"));
      await soft(amountCell).toContainText(amountSign);
    });
  }

  @step("Open history from top bar")
  async openFromTopBar() {
    await this.historyButton.click();
    await expect(this.page).toHaveURL(/\/history/);
  }

  @step("Expect the Crypto history tab")
  async expectCryptoHistoryTab() {
    await expect(this.historyPage).toBeVisible();
    await this.softExpect(async soft => {
      await soft(this.cryptoHistoryTab).toBeVisible();
    });
  }

  @step("Expect the Card history tab")
  async expectCardHistoryTab() {
    await expect(this.cardHistoryTab).toBeVisible();
  }

  @step("Open the Card history tab")
  async openCardHistoryTab() {
    await this.cardHistoryTab.click();
    await expect(this.cardHistoryList).toBeVisible();
  }

  @step("Open the first card transaction")
  async openFirstCardTransaction() {
    await this.cardHistoryRows.first().click();
  }

  @step("Expect the card transaction detail")
  async expectCardTransactionDetail() {
    await expect(this.cardTransactionDetail).toBeVisible();
    await expect(this.cardTransactionDetailAmount).toContainText(/\d/);
    await expect(this.cardTransactionDetailStatus).toHaveText(
      /Status\s*(Confirmed|Pending|Declined|Reverted)/,
    );
  }

  @step("Expect history page to be visible")
  async expectHistoryPageVisible() {
    await expect(this.historyPage).toBeVisible();
  }

  @step("Expect four-column layout (Type, Address, Amount, Value)")
  async expectFourColumnLayout() {
    await this.softExpect(async soft => {
      await soft(this.columnType).toHaveText("Type");
      await soft(this.columnAddress).toHaveText("Address");
      await soft(this.columnAmount).toHaveText("Amount");
      await soft(this.columnValue).toHaveText("Value");
    });
  }

  @step("Expect row renders for IN operation")
  async expectRowRendersForIn() {
    await this.expectFirstHistoryRowRenders({
      typeLabel: "Received",
      addressPrefix: "From",
      amountSign: "+",
    });
  }

  @step("Expect row renders for OUT operation")
  async expectRowRendersForOut() {
    await this.expectFirstHistoryRowRenders({
      typeLabel: "Sent",
      addressPrefix: "To",
      amountSign: "-",
    });
  }

  @step("Click first operation row")
  async clickFirstOperationRow(): Promise<ClickedHistoryOperationSnapshot> {
    const firstRow = this.operationRows.first();
    const testIdAttr = await firstRow.getAttribute("data-testid");
    const prefix = "history-operation-row-";
    if (!testIdAttr?.startsWith(prefix)) {
      throw new Error(`Expected row data-testid "${prefix}*", got "${testIdAttr ?? "null"}"`);
    }
    const operationId = testIdAttr.slice(prefix.length);

    const typeLabel = (await firstRow.getByTestId("history-operation-type").textContent())!.trim();
    const fiatAmountText = (await firstRow.getByTestId("history-operation-value").innerText())
      .replace(/\s+/g, " ")
      .trim();

    await firstRow.click();
    return { typeLabel, fiatAmountText, operationId };
  }

  @step("Click Export CSV button")
  async clickExportCsv() {
    await this.actionsMenuButton.click();
    await this.exportCsvButton.click();
    await expect(this.exportDialog).toBeVisible();
  }

  @step("Select first account for export")
  async selectFirstAccountForExport() {
    await this.exportFirstAccount.click();
  }

  @step("Expect export button to be enabled")
  async expectExportButtonEnabled() {
    await expect(this.exportCsvConfirm).toBeEnabled({ timeout: TIMEOUT.xxlarge });
  }

  @step("Confirm CSV export and wait for file (testId: $0)")
  async confirmExportCsvAndWaitForFile(testId: string) {
    await this.exportCsvConfirm.click();
    await FileUtils.waitForFileAndMove({
      sourcePath: HistoryPage.exportSourcePath(testId),
      targetPath: HistoryPage.exportArtifactPath(testId),
    });
    await expect(this.exportSuccessTitle).toBeVisible();
    await expect(this.exportDoneButton).toBeVisible();
  }

  @step("Expect exported CSV contains data (testId: $0)")
  async expectExportedFileContents(testId: string) {
    const fileContents = await readFile(HistoryPage.exportArtifactPath(testId), "utf-8");
    await this.softExpect(soft => {
      soft(fileContents).toContain("Operation Date");
      soft(fileContents).toContain("Operation Hash");
      soft(fileContents).toContain("Account Name");
      soft(fileContents.trim().split(/\r?\n/).length).toBeGreaterThan(1);
    });
  }

  @step("Close export success dialog")
  async closeExportSuccessDialog() {
    await this.exportDoneButton.click();
    await expect(this.exportSuccessTitle).not.toBeVisible();
  }
}
