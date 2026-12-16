import React from "react";
import { render, screen } from "tests/testSetup";
import { AnalyticsConsentScreen } from "../AnalyticsConsentScreen";
import { t } from "~/renderer/i18n/init";

const baseProps = {
  shouldWeTrack: false,
  onAcceptAll: jest.fn(),
  onRefuseAll: jest.fn(),
  onPrevious: jest.fn(),
  onOpenPreferences: jest.fn(),
  onOpenTrackingPolicy: jest.fn(),
};

const copy = {
  title: t("analyticsOptInScreen.main.title"),
  acceptAll: t("analyticsOptInScreen.main.ctaAcceptAll"),
  refuseAll: t("analyticsOptInScreen.main.ctaRefuseAll"),
  previous: t("analyticsOptInScreen.main.ctaPrevious"),
  setPreferences: t("analyticsOptInScreen.main.setPreferencesLink"),
  trackingPolicy: t("analyticsOptInScreen.footer.trackingPolicyLink"),
};

describe("AnalyticsConsentScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should render main copy and actions", () => {
    render(<AnalyticsConsentScreen {...baseProps} />);

    expect(screen.getByRole("heading", { name: copy.title })).toBeVisible();
    expect(screen.getByRole("button", { name: copy.acceptAll })).toBeVisible();
    expect(screen.getByRole("button", { name: copy.refuseAll })).toBeVisible();
    expect(screen.getByRole("button", { name: copy.previous })).toBeVisible();
    expect(screen.getByRole("button", { name: copy.setPreferences })).toBeVisible();
    expect(screen.getByRole("link", { name: copy.trackingPolicy })).toBeVisible();
  });

  it("should render the consent illustration", () => {
    const { container } = render(<AnalyticsConsentScreen {...baseProps} />);
    expect(container.querySelector("img")?.getAttribute("src")).toContain(
      "analyticsConsentIllustrationDark",
    );
  });

  it("should call action handlers when buttons are pressed", async () => {
    const { user } = render(<AnalyticsConsentScreen {...baseProps} />);

    await user.click(screen.getByRole("button", { name: copy.acceptAll }));
    await user.click(screen.getByRole("button", { name: copy.refuseAll }));
    await user.click(screen.getByRole("button", { name: copy.previous }));
    await user.click(screen.getByRole("button", { name: copy.setPreferences }));
    await user.click(screen.getByRole("link", { name: copy.trackingPolicy }));

    expect(baseProps.onAcceptAll).toHaveBeenCalledTimes(1);
    expect(baseProps.onRefuseAll).toHaveBeenCalledTimes(1);
    expect(baseProps.onPrevious).toHaveBeenCalledTimes(1);
    expect(baseProps.onOpenPreferences).toHaveBeenCalledTimes(1);
    expect(baseProps.onOpenTrackingPolicy).toHaveBeenCalledTimes(1);
  });
});
