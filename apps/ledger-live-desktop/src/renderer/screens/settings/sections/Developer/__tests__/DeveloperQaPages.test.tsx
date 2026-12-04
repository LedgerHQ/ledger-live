import React from "react";
import { Link, Route, Routes } from "react-router";
import { render, screen } from "tests/testSetup";
import SectionDeveloper from "..";

describe("the QA pages of the legacy Developer settings", () => {
  it.each([
    ["device-intent-executor-qa", "Device Intent Executor playground", "Mode"],
    ["large-screen-upsell-qa", "Large-screen upsell", "Feature on"],
    ["analytics-consent-opt-in-qa", "Analytics consent QA", "What happens now?"],
    ["generic-awareness-modal-qa", "Generic awareness modal — QA", "Saved QA content cards"],
    ["info-state-qa", "InfoState playground", "Open tone cycle preview"],
    ["device-action-content-qa", "DeviceActionContent playground", "Device tag: On"],
  ])(
    "show %s under its title and go back to where it was opened",
    async (qaPage, title, toolText) => {
      const { user } = render(
        <Routes>
          <Route path="/settings/developer/*" element={<SectionDeveloper />} />
          <Route path="/origin" element={<Link to={`/settings/developer/${qaPage}`}>Open</Link>} />
        </Routes>,
        { initialRoute: "/origin" },
      );

      await user.click(screen.getByText("Open"));
      expect(screen.getByText(title)).toBeVisible();
      expect(screen.getByText(toolText)).toBeVisible();

      await user.click(screen.getByRole("button", { name: "Back" }));
      expect(screen.getByText("Open")).toBeVisible();
    },
  );
});
