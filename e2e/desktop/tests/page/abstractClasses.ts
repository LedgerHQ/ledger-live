import { Page, expect, ElectronApplication } from "@playwright/test";
import { step } from "tests/misc/reporters/step";
import { softExpect } from "tests/utils/softExpect";

import type { SoftExpectMatcher, SoftExpectOptions } from "tests/utils/softExpect";

type OptionWithTextAndFollowingTextOptions = {
  text: string;
  followingText: string;
};

export abstract class PageHolder {
  constructor(
    protected page: Page,
    protected readonly electronApp?: ElectronApplication,
  ) {}

  protected async softExpect(
    assertion: (soft: SoftExpectMatcher) => Promise<void> | void,
    options: SoftExpectOptions = {},
  ) {
    await softExpect({ page: this.page, assertion }, options);
  }

  getPage() {
    return this.page;
  }
}

export abstract class Component extends PageHolder {
  protected dropdownOptions = this.page.locator("div.select__option");
  protected dropdownOptionsList = this.page.getByTestId("select-options-list");
  protected optionWithText = (text: string) =>
    this.page.locator(`//*[contains(text(),"${text}")]`).first();
  protected optionWithTextAndFollowingText = (options: OptionWithTextAndFollowingTextOptions) => {
    const { text, followingText } = options;
    return this.page
      .locator(
        `//*[contains(text(),"${text}")]/following::span[contains(text(),"${followingText}")]`,
      )
      .first();
  };
  protected loadingSpinner = this.page.getByTestId("loading-spinner");
  protected toaster = this.page.getByTestId("toaster");
  protected transactionSentText = "Transaction sent !";

  @step("Waiting for app to fully load")
  async waitForPageDomContentLoadedState() {
    return await this.page.waitForLoadState("domcontentloaded");
  }

  @step("Check URL contains all values")
  async expectUrlToContainAll(url: string, values: string[]) {
    if (!url) {
      throw new Error("URL is null or undefined");
    }
    const normalizedUrl = url.toLowerCase();
    for (const value of values) {
      expect(normalizedUrl).toContain(value.toLowerCase());
    }
  }

  @step("Check toaster is visible")
  async expectTransactionSentToasterToBeVisible() {
    await expect(this.toaster).toBeVisible();
    await expect(this.toaster).toContainText(this.transactionSentText);
  }
}

export abstract class AppPage extends Component {
  readonly pageView = (pageId: string) => this.page.getByTestId(`page-view-${pageId}`);
}
