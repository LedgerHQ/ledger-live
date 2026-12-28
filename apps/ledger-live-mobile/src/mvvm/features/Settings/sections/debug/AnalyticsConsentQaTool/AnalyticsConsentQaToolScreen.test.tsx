import React from "react";
import { render, screen } from "@tests/test-renderer";
import { AnalyticsConsentQaToolScreen } from "./AnalyticsConsentQaToolScreen";

describe("Analytics consent QA tool screen", () => {
  it("shows the scenarios by default and the stored consent fields after switching to Inspect", async () => {
    const { user } = render(<AnalyticsConsentQaToolScreen />);

    expect(screen.getByText("Reset all")).toBeVisible();
    expect(screen.queryByText("Stored on this device")).toBeNull();

    await user.press(screen.getByText("Inspect"));

    expect(screen.getByText("Stored on this device")).toBeVisible();
    expect(screen.getByText("Saved policy version")).toBeVisible();
  });
});
