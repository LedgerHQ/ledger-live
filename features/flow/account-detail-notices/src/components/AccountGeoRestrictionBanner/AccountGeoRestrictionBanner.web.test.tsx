import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { I18nWrapper } from "../../__tests__/i18nWrapper";
import { AccountGeoRestrictionBanner } from "./AccountGeoRestrictionBanner";

describe("AccountGeoRestrictionBanner (Web)", () => {
  it("shows the restriction copy and opens the link", async () => {
    const onOpenLink = jest.fn();
    render(<AccountGeoRestrictionBanner link="https://ledger.com/geo" onOpenLink={onOpenLink} />, {
      wrapper: I18nWrapper,
    });

    expect(screen.getByText("Limited availability")).toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole("button", { name: "Learn more" }));

    expect(onOpenLink).toHaveBeenCalledWith("https://ledger.com/geo");
  });
});
