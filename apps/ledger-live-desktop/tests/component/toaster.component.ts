import { expect } from "@playwright/test";
import { step } from "../misc/reporters/step";
import { Component } from "tests/page/abstractClasses";

export class Toaster extends Component {
  private readonly closeButtons = this.page
    .locator('[data-slot="toast-viewport"]')
    .getByRole("button", { name: "Close" });

  @step("Close every toast")
  async closeAll() {
    await expect(async () => {
      if ((await this.closeButtons.count()) > 0) await this.closeButtons.first().click();
      expect(await this.closeButtons.count()).toBe(0);
    }).toPass({ timeout: 10_000 });
  }
}
