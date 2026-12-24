import { byId } from "@e2e-mobile/components/ElementHandle";
import { isFeatureEnabledForCurrency } from "@e2e-mobile/utils/featureFlags";
import { step } from "@wdio/allure-reporter";

type ReceivePageHeaderOptions = {
  tickerName: string;
  accountName: string;
};

export class ReceivePage {
  private readonly addressScreen = byId("receive-address");
  private readonly addressCloseButton = byId("receive-address-close");
  private readonly addressSummary = byId("receive-address-summary");
  private readonly addressQrCode = byId("receive-address-qr-code");
  private readonly verifyTile = byId("receive-address-verify");
  private readonly verifyAddressButton = byId("button-verify-my-address");
  private readonly dontVerifyAddressButton = byId("button-DontVerify-my-address");
  private readonly confirmDontVerifyButton = byId("button-confirm-dont-verify");
  private readonly closeButton = byId("NavigationHeaderCloseButton");
  private readonly addressValue = byId("receive-address-value");
  private readonly freshAddress = byId("receive-verifyAddress-freshAdress");
  private readonly addressDisplayed = byId("receive-address-displayed");
  private readonly addressDisplayedGotItButton = byId("receive-address-displayed-got-it");
  private readonly scrollView = byId("receive-screen-scrollView");
  private readonly accountAddress = byId("receive-fresh-address");
  private readonly accountName = (name: string) => byId(`receive-account-name-${name}`);
  private readonly confirmationTitle = (ticker: string) =>
    byId(`receive-confirmation-title-${ticker}`);
  private readonly qrCodeContainer = (accountName: string) =>
    byId(`receive-qr-code-container-${accountName}`);

  usesNewFlow(currencyId: string): boolean {
    return isFeatureEnabledForCurrency("newReceiveFlow", currencyId);
  }

  async expectAddressScreenDisplayed(): Promise<void> {
    await step("Expect the new receive screen to be displayed", async () => {
      await this.addressScreen.waitVisible();
    });
  }

  async expectAddressSummaryVisible(): Promise<void> {
    await step("Expect the address summary to be visible", async () => {
      await this.addressSummary.waitVisible();
    });
  }

  async expectQrCodeVisible(): Promise<void> {
    await step("Expect the QR code to be visible", async () => {
      await this.addressQrCode.expectVisible();
    });
  }

  async expectVerifyEnabled(): Promise<void> {
    await step("Expect the Verify tile to be enabled", async () => {
      await this.verifyTile.expectEnabled();
    });
  }

  async expectAddressShown(): Promise<void> {
    await step("Expect the new receive screen to show an address", async () => {
      await this.expectAddressScreenDisplayed();
      await this.expectAddressSummaryVisible();
      await this.expectQrCodeVisible();
      await this.expectVerifyEnabled();
    });
  }

  async selectVerifyAddress(): Promise<void> {
    await step("Accept to verify address", async () => {
      await this.verifyAddressButton.tap();
    });
  }

  async doNotVerifyAddress(options?: { onlyIfVisible: boolean }): Promise<void> {
    await step("Refuse to verify address", async () => {
      if (options?.onlyIfVisible && !(await this.dontVerifyAddressButton.isVisible())) {
        return;
      }
      await this.dontVerifyAddressButton.tap();
      await this.confirmDontVerifyButton.tap();
    });
  }

  async getAddressDisplayed(): Promise<string> {
    return await step("Get the address displayed on the new receive screen", async () => {
      return (await this.addressValue.getText()).replaceAll(/\s+/g, "");
    });
  }

  async tapVerify(): Promise<void> {
    await step("Tap Verify", async () => {
      await this.verifyTile.tap();
    });
  }

  async getFreshAddressDisplayed(): Promise<string> {
    return await step("Get the fresh address displayed", () => this.freshAddress.getText());
  }

  async expectAddressSecurelyDisplayed(): Promise<void> {
    await step("Expect the address to be securely displayed on the device", async () => {
      await this.addressDisplayed.waitVisible();
    });
  }

  async closeAddressSecurelyDisplayed(): Promise<void> {
    await step("Close the address securely displayed screen", async () => {
      await this.addressDisplayedGotItButton.tap();
      await this.addressDisplayed.waitNotExist();
    });
  }

  async expectAddress(address: string): Promise<void> {
    await step(
      `Expect the address displayed on the new receive screen to be ${address}`,
      async () => {
        await this.addressValue.expectText(address, { ignoreWhitespace: true });
      },
    );
  }

  private async expectReceivePageHeader(options: ReceivePageHeaderOptions): Promise<void> {
    const { tickerName, accountName } = options;

    await step(`Expect receive page header ${tickerName} for ${accountName}`, async () => {
      await this.accountAddress.waitVisible();
      await this.confirmationTitle(tickerName).expectVisible();
      await this.accountName(accountName).expectVisible();
    });
  }

  async expectReceivePageIsDisplayed(options: ReceivePageHeaderOptions): Promise<void> {
    const { tickerName, accountName } = options;

    await step(
      `Expect account receive page is displayed for ${accountName} (${tickerName})`,
      async () => {
        const qrCodeContainer = this.qrCodeContainer(accountName);

        await this.expectReceivePageHeader({ tickerName, accountName });
        await qrCodeContainer.scrollTo(this.scrollView);
        await qrCodeContainer.expectVisible();
      },
    );
  }

  async expectAddressIsCorrect(address: string): Promise<void> {
    await step(`Expect given address is displayed on receive page ${address}`, async () => {
      await this.accountAddress.expectText(address);
    });
  }

  async closePage(options?: { onlyIfVisible: boolean }): Promise<void> {
    await step("Close the receive page", async () => {
      if (options?.onlyIfVisible && !(await this.closeButton.isVisible())) {
        return;
      }
      await this.closeButton.tap();
    });
  }

  async closeAddressScreen(options?: { onlyIfVisible: boolean }): Promise<void> {
    await step("Close the new receive screen", async () => {
      if (options?.onlyIfVisible && !(await this.addressCloseButton.isVisible())) {
        return;
      }
      await this.addressCloseButton.tap();
      await this.addressScreen.waitNotExist();
    });
  }
}
