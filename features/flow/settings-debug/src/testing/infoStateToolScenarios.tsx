import React from "react";
import { I18nWrapper } from "./i18nWrapper";
import { InfoStateTool } from "../screens/InfoStateTool/InfoStateTool";
import { INFO_STATE_TOOL_TEST_IDS as IDS } from "../screens/InfoStateTool/infoStateToolTestIds";

export type InfoStateToolTestDriver = Readonly<{
  platform: "mobile" | "desktop";
  render: (ui: React.ReactElement) => void;
  pressTestId: (testID: string) => Promise<void>;
  pressText: (text: string) => Promise<void>;
  hasText: (text: string) => boolean;
  hasTestId: (testID: string) => boolean;
}>;

export function describeInfoStateTool(driver: InfoStateToolTestDriver) {
  const renderTool = () =>
    driver.render(
      <I18nWrapper>
        <InfoStateTool />
      </I18nWrapper>,
    );

  describe(`InfoStateTool on ${driver.platform}`, () => {
    it("previews the selected preset with its title, description and actions", async () => {
      renderTool();

      await driver.pressText("Error");
      await driver.pressTestId(IDS.openPreview);

      expect(driver.hasText("Error state title")).toBe(true);
      expect(driver.hasTestId(IDS.primaryCta)).toBe(true);
      expect(driver.hasTestId(IDS.secondaryCta)).toBe(true);
    });

    it("removes a part of the preview when its visibility is switched off", async () => {
      renderTool();

      await driver.pressText("Primary CTA: On");
      await driver.pressTestId(IDS.openPreview);

      expect(driver.hasTestId(IDS.primaryCta)).toBe(false);
      expect(driver.hasTestId(IDS.secondaryCta)).toBe(true);
      expect(driver.hasText("Primary CTA: Off")).toBe(true);
    });

    it("cycles through the tones without closing the preview", async () => {
      renderTool();

      await driver.pressTestId(IDS.openCyclePreview);
      expect(driver.hasText("Error state")).toBe(true);

      await driver.pressTestId(IDS.cycleNextCta);

      expect(driver.hasText("Info state")).toBe(true);
      expect(driver.hasText("Next: Success")).toBe(true);
    });
  });
}
