import React from "react";
import { act, render, screen, withFlagOverrides } from "tests/testSetup";
import { simulateScrollLayout } from "tests/utils/simulateScrollLayout";
import { PortfolioServicesEntryPoints } from "..";

const mockScrollBy = jest.fn();

const servicesFlags = withFlagOverrides({
  entryPointsServices: {
    enabled: true,
    params: { services: ["perps", "borrow", "predictions"] },
  },
  ptxPerpsLiveApp: { enabled: true, params: { manifest_id: "perps-live-app" } },
  ptxBorrowLiveApp: { enabled: true },
  ptxPredictionsLiveAppDesktop: {
    enabled: true,
    params: { manifest_id: "predictions-live-app" },
  },
});

describe("PortfolioServicesEntryPoints", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should scroll the cards inside the section when they don't fit", async () => {
    const { user } = render(<PortfolioServicesEntryPoints />, { initialState: servicesFlags });
    const scrollContainer = screen.getByTestId("portfolio-services-entry-points-scroll-container");
    scrollContainer.scrollBy = mockScrollBy;
    act(() => simulateScrollLayout(scrollContainer, 0, 100, 1000));

    expect(scrollContainer).toContainElement(screen.getByTestId("portfolio-services-entry-points"));

    await user.click(screen.getByLabelText("Scroll right"));

    expect(mockScrollBy).toHaveBeenCalledTimes(1);
  });
});
