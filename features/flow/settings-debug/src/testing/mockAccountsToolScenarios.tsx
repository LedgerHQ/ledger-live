import React from "react";
import type { MockAccountsRequest } from "../model/mockAccountsToolVocabulary";
import type { MockAccountsToolPort } from "../ports";
import { MockAccountsTool } from "../screens/MockAccountsTool/MockAccountsTool";
import { MOCK_ACCOUNTS_TOOL_TEST_IDS as TEST_IDS } from "../screens/MockAccountsTool/mockAccountsToolTestIds";
import { createFakeMockAccountsToolPort } from "./fakeSettingsDebugPort";
import { I18nWrapper } from "./i18nWrapper";

export type MockAccountsToolTestDriver = Readonly<{
  platform: string;
  render: (ui: React.ReactElement) => void;
  press: (testID: string) => Promise<void>;
  pressRowButton: (testID: string, label: string) => Promise<void>;
  type: (testID: string, text: string) => Promise<void>;
  findByText: (text: string) => Promise<unknown>;
  findByTestId: (testID: string) => Promise<unknown>;
  getByTestId: (testID: string) => unknown;
  queryByTestId: (testID: string) => unknown;
}>;

export function describeMockAccountsTool(driver: MockAccountsToolTestDriver) {
  function renderTool(overrides: Partial<MockAccountsToolPort> = {}) {
    const port = createFakeMockAccountsToolPort(overrides);
    driver.render(
      <I18nWrapper>
        <MockAccountsTool port={port} />
      </I18nWrapper>,
    );
    return port;
  }

  describe(`MockAccountsTool on ${driver.platform}`, () => {
    it.each<["random" | "empty" | "stablecoins" | "stocks", string, MockAccountsRequest]>([
      ["random", "Generate 10 accounts", { kind: "random", count: 10 }],
      ["empty", "Generate empty account", { kind: "empty" }],
      ["stablecoins", "Generate 7 stablecoin accounts", { kind: "stablecoins" }],
      ["stocks", "Generate 3 stock accounts", { kind: "stocks" }],
    ])("should generate the %s preset once confirmed", async (preset, label, request) => {
      const port = renderTool();

      await driver.pressRowButton(TEST_IDS.preset(preset), label);
      expect(port.generate).not.toHaveBeenCalled();
      await driver.press(TEST_IDS.confirmGenerate);

      expect(port.generate).toHaveBeenCalledWith(request);
      expect(await driver.findByText("Generated 1 mock account.")).toBeVisible();
    });

    it("should generate nothing when the replacement is cancelled", async () => {
      const port = renderTool();

      await driver.pressRowButton(TEST_IDS.preset("empty"), "Generate empty account");
      await driver.press(TEST_IDS.confirmCancel);

      expect(port.generate).not.toHaveBeenCalled();
    });

    it("should show the failure when generation rejects", async () => {
      renderTool({ generate: jest.fn().mockRejectedValue(new Error("boom")) });

      await driver.pressRowButton(TEST_IDS.preset("empty"), "Generate empty account");
      await driver.press(TEST_IDS.confirmGenerate);

      expect(await driver.findByText("Failed to generate mock accounts.")).toBeVisible();
    });

    it("should filter currencies by name or ticker", async () => {
      renderTool();

      await driver.pressRowButton(TEST_IDS.currencies, "Choose currencies...");
      await driver.findByTestId(TEST_IDS.pickerSearch);
      await driver.type(TEST_IDS.pickerSearch, "sol");

      expect(driver.getByTestId(TEST_IDS.pickerCurrency("solana"))).toBeVisible();
      expect(driver.queryByTestId(TEST_IDS.pickerCurrency("bitcoin"))).toBeNull();
    });

    it("should generate the picked currencies with their token ids", async () => {
      const port = renderTool();

      await driver.pressRowButton(TEST_IDS.currencies, "Choose currencies...");
      await driver.findByTestId(TEST_IDS.pickerSearch);
      for (const id of ["bitcoin", "solana", "bitcoin", "ethereum"]) {
        await driver.press(TEST_IDS.pickerCurrency(id));
      }
      await driver.press(TEST_IDS.pickerDone);
      await driver.type(`${TEST_IDS.tokenIds}-input`, " Base/ERC20/USDC ,");
      await driver.press(`${TEST_IDS.tokenIds}-submit`);
      await driver.press(TEST_IDS.confirmGenerate);

      expect(port.generate).toHaveBeenCalledWith({
        kind: "custom",
        currencyIds: ["ethereum", "solana"],
        tokenIds: ["base/erc20/usdc"],
      });
      expect(await driver.findByText("Generated 1 mock account.")).toBeVisible();
    });
  });
}
