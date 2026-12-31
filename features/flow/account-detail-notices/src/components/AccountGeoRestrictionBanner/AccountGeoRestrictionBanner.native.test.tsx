import React from "react";
import { render, screen, userEvent } from "@testing-library/react-native";
import { I18nWrapper } from "../../__tests__/i18nWrapper";
import { AccountGeoRestrictionBanner } from "./AccountGeoRestrictionBanner";

describe("AccountGeoRestrictionBanner (Native)", () => {
  it("shows the restriction copy and opens the link", async () => {
    const onOpenLink = jest.fn();
    render(
      <AccountGeoRestrictionBanner
        link="https://ledger.com/geo"
        onOpenLink={onOpenLink}
        testID="geo"
      />,
      { wrapper: I18nWrapper },
    );

    expect(screen.getByText("Limited availability")).toBeVisible();
    await userEvent.setup().press(screen.getByTestId("geo-geoRestricted-action"));

    expect(onOpenLink).toHaveBeenCalledWith("https://ledger.com/geo");
  });
});
