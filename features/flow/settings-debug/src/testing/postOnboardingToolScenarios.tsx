import React from "react";
import { PostOnboardingTool } from "../screens/PostOnboardingTool/PostOnboardingTool";
import { POST_ONBOARDING_TOOL_TEST_IDS as TEST_IDS } from "../screens/PostOnboardingTool/postOnboardingToolTestIds";
import { createFakePostOnboardingToolPort } from "./fakeSettingsDebugPort";
import { I18nWrapper } from "./i18nWrapper";

export type PostOnboardingToolTestDriver = Readonly<{
  platform: string;
  render: (ui: React.ReactElement) => void;
  pressRow: (testID: string) => Promise<void>;
  pressRowButton: (testID: string, label: string) => Promise<void>;
}>;

const NOW = new Date("2026-01-02T03:04:05.000Z");

export function describePostOnboardingTool(driver: PostOnboardingToolTestDriver) {
  function renderTool() {
    const port = createFakePostOnboardingToolPort();
    driver.render(
      <I18nWrapper>
        <PostOnboardingTool port={port} />
      </I18nWrapper>,
    );
    return port;
  }

  describe(`PostOnboardingTool on ${driver.platform}`, () => {
    beforeEach(() => {
      jest.useFakeTimers({ now: NOW, doNotFake: ["setTimeout", "setInterval"] });
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it("starts the mock Stax post onboarding", async () => {
      const port = renderTool();

      await driver.pressRowButton(TEST_IDS.start("stax", true), "Start");

      expect(port.startPostOnboarding).toHaveBeenCalledWith({ device: "stax", mock: true });
    });

    it("sets the onboarding date to today, then resets it", async () => {
      const port = renderTool();

      await driver.pressRowButton(TEST_IDS.setOnboardingDate, "Set");
      await driver.pressRowButton(TEST_IDS.resetOnboardingDate, "Reset");

      expect(port.setOnboardingDate).toHaveBeenNthCalledWith(1, NOW);
      expect(port.setOnboardingDate).toHaveBeenNthCalledWith(2, null);
    });

    it("opens the hub and fakes a complete Recover subscription", async () => {
      const port = renderTool();

      await driver.pressRow(TEST_IDS.openHub);
      await driver.pressRowButton(TEST_IDS.recover("complete"), "Apply");

      expect(port.openHub).toHaveBeenCalledTimes(1);
      expect(port.setRecoverState).toHaveBeenCalledWith("complete");
    });
  });
}
