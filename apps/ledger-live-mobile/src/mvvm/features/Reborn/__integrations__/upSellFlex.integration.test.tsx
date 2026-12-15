import { track } from "@shared/analytics";
import React from "react";
import { render } from "@tests/test-renderer";
import { i18n } from "~/context/Locale";
import { MockComponent } from "./shared";

describe("UpsellFlex", () => {
  it("Should render UpsellFlex", async () => {
    const { getByText } = render(<MockComponent />);

    expect(getByText(i18n.t("buyDevice.title"))).toBeVisible();
    expect(getByText(i18n.t("buyDevice.cta"))).toBeVisible();
    expect(getByText(i18n.t("buyDevice.footer"))).toBeVisible();
  });

  it("Should call tracking correctly", async () => {
    const { user, getByText } = render(<MockComponent />);
    await user.press(getByText(i18n.t("buyDevice.footer")));
    expect(track).toHaveBeenCalledWith("message_clicked", {
      message: "I already have a device, set it up now",
      page: "Upsell Flex",
    });

    await user.press(getByText(i18n.t("buyDevice.cta")));
    expect(track).toHaveBeenCalledWith("message_clicked", {
      message: "I already have a device, set it up now",
      page: "Upsell Flex",
    });
  });
});
