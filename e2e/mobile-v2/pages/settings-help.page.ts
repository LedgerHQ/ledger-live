import path from "node:path";
import { byId } from "@e2e-mobile/components/ElementHandle";
import { readFileAsString, waitForFileToExist } from "@e2e-mobile/utils/FileUtils";
import { step } from "@wdio/allure-reporter";

export class SettingsHelpPage {
  // components
  private readonly exportLogsRow = byId("export-logs-row");

  // steps
  async clickOnExportLogsRow() {
    await step("Click on Export Logs Row", async () => {
      await this.exportLogsRow.tap();
    });
  }

  async verifyLogsAreExported() {
    await step("Verify logs are exported", async () => {
      const filePath = path.resolve(__dirname, "../artifacts/ledgerwallet-logs.txt");

      const fileExists = await waitForFileToExist(filePath);
      expect(fileExists).toBeTruthy();

      const logs = await readFileAsString(filePath);
      expect(logs.length).toBeGreaterThan(0);
    });
  }
}
