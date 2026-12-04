import React from "react";
import { useTranslation } from "react-i18next";
import type { PostOnboardingToolDevice } from "@features/flow-settings-debug";
import { SettingsSectionRow } from "~/renderer/screens/settings/SettingsSection";
import { Button } from "@ledgerhq/lumen-ui-react";
import { Flex } from "@ledgerhq/react-ui";
import { usePostOnboardingToolAdapter } from "LLD/features/Settings/sections/postOnboardingTool/usePostOnboardingToolAdapter";

const DEVICES_SUPPORTED_BY_POST_ONBOARDING: ReadonlyArray<{
  device: PostOnboardingToolDevice;
  translationKey: string;
  dataTestId: string;
}> = [
  {
    device: "stax",
    translationKey: "testStaxPostonboarding",
    dataTestId: "postonboarding-tester-button",
  },
  {
    device: "europa",
    translationKey: "testEuropaPostonboarding",
    dataTestId: "europa-postonboarding-tester-button",
  },
  {
    device: "apex",
    translationKey: "testApexPostonboarding",
    dataTestId: "apex-postonboarding-tester-button",
  },
];

const PostOnboardingHubTester = () => {
  const { t } = useTranslation();
  const { onboardingDate, startPostOnboarding, setOnboardingDate } = usePostOnboardingToolAdapter();

  return (
    <>
      {DEVICES_SUPPORTED_BY_POST_ONBOARDING.map(({ device, translationKey, dataTestId }) => (
        <SettingsSectionRow
          key={`post-onboarding-hub-test-row-${device}`}
          title={t(`settings.experimental.features.${translationKey}.title`)}
          desc={t(`settings.experimental.features.${translationKey}.description`)}
        >
          <Flex flexDirection={"row"} columnGap={3}>
            <Button
              data-testid={dataTestId}
              onClick={() => startPostOnboarding({ device, mock: true })}
              appearance="accent"
              size="sm"
            >
              {t("postOnboardingDebugger.buttonTitle")} (mock)
            </Button>
            <Button
              onClick={() => startPostOnboarding({ device, mock: false })}
              appearance="accent"
              size="sm"
            >
              {t("postOnboardingDebugger.buttonTitle")}
            </Button>
          </Flex>
        </SettingsSectionRow>
      ))}
      <SettingsSectionRow
        title="onboardingDate"
        desc={`Current: ${onboardingDate ? onboardingDate.toISOString() : "null"}`}
      >
        <Flex flexDirection={"row"} columnGap={3}>
          <Button onClick={() => setOnboardingDate(new Date())} appearance="accent" size="sm">
            Set to today
          </Button>
          <Button onClick={() => setOnboardingDate(null)} appearance="base" size="sm">
            Reset to null
          </Button>
        </Flex>
      </SettingsSectionRow>
    </>
  );
};

export default PostOnboardingHubTester;
