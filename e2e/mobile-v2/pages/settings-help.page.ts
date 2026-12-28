import path from "node:path";
import { TIMEOUT } from "@ledgerhq/live-e2e-shared/timeouts";
import { byId } from "@e2e-mobile/components/ElementHandle";
import {
  readFileAsString,
  removeFileIfExists,
  waitForFileToExist,
} from "@e2e-mobile/utils/FileUtils";
import { isFeatureEnabled } from "@e2e-mobile/utils/featureFlags";
import { step } from "@wdio/allure-reporter";

const EXPORTED_LOGS_PATH = path.resolve(__dirname, "../artifacts/ledgerwallet-logs.txt");

export class SettingsHelpPage {
  // components
  private readonly exportLogsRow = byId("export-logs-row");
  private readonly helpScreen = byId("my-wallet-help-screen");
  private readonly saveLogsRow = byId("settings-help-saveLogs");

  // steps
  async clearExportedLogs() {
    await step("Clear previously exported logs", async () => {
      await removeFileIfExists(EXPORTED_LOGS_PATH);
    });
  }

  async clickOnExportLogsRow() {
    await step("Click on Export Logs Row", async () => {
      if (isFeatureEnabled("newSettings")) {
        await this.helpScreen.waitVisible(TIMEOUT.medium);
        await this.saveLogsRow.tap();
        return;
      }
      await this.exportLogsRow.tap();
    });
  }

  async verifyLogsAreExported() {
    await step("Verify logs are exported", async () => {
      const fileExists = await waitForFileToExist(EXPORTED_LOGS_PATH);
      expect(fileExists).toBeTruthy();

      const logs = await readFileAsString(EXPORTED_LOGS_PATH);
      expect(logs.length).toBeGreaterThan(0);
    });
  }
}
