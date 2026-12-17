import { Step } from "jest-allure2-reporter/api";
import * as path from "path";
import { FileUtils } from "@e2e/utils/fileUtils";
import { byId } from "@e2e/helpers/elements/native";
import { isNewSettingsEnabled } from "@e2e/utils/featureFlagUtils";

export default class SettingsHelpPage {
  private readonly exportLogsRow = byId("export-logs-row");
  private readonly clearCacheRow = byId("clear-cache-row");
  private readonly clearCacheButton = byId("clear-cache-button");
  private readonly ledgerSupportRow = (url: string) => byId(`ledger-support-row-${url}`);

  @Step("Expect Ledger Support row to be displayed")
  async expectLedgerSupportAccess() {
    if (isNewSettingsEnabled()) {
      const failures = await app.newSettings.expectHelpRowsSoft();
      jestExpect(failures).toEqual([]);
      return;
    }
    await this.ledgerSupportRow("https://support.ledger.com/").expectVisible();
  }

  @Step("Click on Export Logs Row")
  async clickOnExportLogsRow() {
    if (isNewSettingsEnabled()) {
      await app.newSettings.tapHelpRow("saveLogs");
      return;
    }
    await this.exportLogsRow.tap();
  }

  @Step("Verify logs are exported")
  async verifyLogsAreExported() {
    const fileName = "ledgerwallet-logs.txt";
    const filePath = path.resolve(__dirname, `../../artifacts/${fileName}`);

    const fileExists = await FileUtils.waitForFileToExist(filePath);
    jestExpect(fileExists).toBeTruthy();

    const logs = await FileUtils.readFileAsString(filePath);
    jestExpect(logs.length).toBeGreaterThan(0);
  }

  @Step("Click on Clear Cache Row")
  async clickOnClearCacheRow() {
    if (isNewSettingsEnabled()) {
      await app.newSettings.tapHelpRow("clearCache");
      return;
    }
    await this.clearCacheRow.tap();
  }

  @Step("Check Clear Cache Modal is displayed")
  async checkClearCacheModalIsDisplayed() {
    if (isNewSettingsEnabled()) {
      await app.newSettings.expectHelpConfirmVisible();
      return;
    }
    await this.clearCacheButton.expectVisible();
  }

  @Step("Click on Clear Cache Button")
  async clickOnClearCacheButton() {
    if (isNewSettingsEnabled()) {
      await app.newSettings.confirmHelpAction();
      return;
    }
    await this.clearCacheButton.tap();
  }
}
