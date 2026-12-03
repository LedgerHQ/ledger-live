import React from "react";
import { useTranslation } from "react-i18next";
import { Routes, Route } from "react-router";
import { useSelector } from "LLD/hooks/redux";
import { userIdSelector } from "@domain/entity-client-identity";
import { TrackScreen } from "@shared/analytics-react";
import { SettingsSectionBody as Body, SettingsSectionRow as Row } from "../../SettingsSection";
import AllowExperimentalAppsToggle from "./AllowExperimentalAppsToggle";
import AllowDebugAppsToggle from "./AllowDebugAppsToggle";
import EnablePlatformDevToolsToggle from "./EnablePlatformDevToolsToggle";
import CatalogProviderInput from "./CatalogProviderInput";
import CustomLockScreenToggle from "./CustomLockScreenToggle";
import CustomLockScreenAssets from "./CustomLockScreenAssets";
import RunLocalAppButton from "./RunLocalAppButton";
import FeatureFlagsSettings from "./FeatureFlagsSettings";
import CoinConfigSettings from "./CoinConfigSettings";
import EnableCountervaluesStagingToggle from "./EnableCountervaluesStagingToggle";
import EnableMockServerTransportToggle from "./EnableMockServerTransportToggle";
import OnboardingAppInstallDebugButton from "./OnboardingAppInstallDebug";
import ExchangeDeveloperMode from "./ExchangeDeveloperMode";
import ExchangeTestPartnerMode from "./ExchangeTestPartnerMode";
import LottieTester from "./LottieTester";
import PostOnboardingHubTester from "./PostOnboardingHubTester";
import AllowDebugReactQueryToggle from "./AllowDebugReactQueryToggle";
import MockAppUpdate from "./MockAppUpdate";
import EnableAnalyticsConsole from "./EnableAnalyticsConsole";
import EnableThemeConsole from "./EnableThemeConsole";
import BrazeTools from "./BrazeTools";
import { RecoverUpsellRow } from "./RecoverUpsellRow";
import CustomCALRefInput from "./CustomCALRefInput";
import EnvVariableOverride from "./EnvVariableOverride";
import { MockAccountGeneratorSection } from "./GenerateMockAccounts";
import AppJsonImporter from "./AppJsonImporter";
import CustomLockScreenTester from "./CustomLockScreenTester";
import FeaturesAndFlowsDevTool from "./FeaturesAndFlowsDevTool";
import AnalyticsConsentOptInDevTool from "./AnalyticsConsentOptInDevTool";
import { AnalyticsConsentOptInDevScreen } from "./AnalyticsConsentOptInDevTool/AnalyticsConsentOptInDevScreen";
import GenericAwarenessModalDevTool from "./GenericAwarenessModalDevTool";
import GenericAwarenessModalDevScreen from "./GenericAwarenessModalDevTool/screens/GenericAwarenessModalDevScreen";
import OpenDevToolsRow from "./OpenDevToolsRow";
import InfoStateDevTool from "./InfoStateDevTool";
import InfoStateDevScreen from "./InfoStateDevTool/screens/InfoStateDevScreen";
import DeviceActionContentDevTool from "./DeviceActionContentDevTool";
import DeviceActionContentDevScreen from "./DeviceActionContentDevTool/screens/DeviceActionContentDevScreen";
import DeviceIntentExecutorDevTool from "./DeviceIntentExecutorDevTool";
import DeviceIntentExecutorDevScreen from "./DeviceIntentExecutorDevTool/screens/DeviceIntentExecutorDevScreen";
import DeviceSimulationDevTool from "./DeviceSimulationDevTool";
import LargeScreenUpsellDevTool from "./LargeScreenUpsellDevTool";
import { LargeScreenUpsellQa } from "LLD/features/LargeScreenUpsell";
import { LegacyCustomLockScreenToolRoute } from "LLD/features/Settings/sections/CustomLockScreenToolScreen";
import { LegacyMockAccountsToolRoute } from "LLD/features/Settings/sections/mockAccountsTool/MockAccountsToolScreen";
import { DeveloperQaScreen } from "./components/DeveloperQaScreen";
import OsUpdatesDebugHub from "LLD/features/OsUpdate/Debug/OsUpdatesDebugHub";
import OsUpdateGallery from "LLD/features/OsUpdate/Debug/Gallery";
import OsUpdatesOrchestratorDebug from "LLD/features/OsUpdate/Debug/Orchestrator";

const Default = () => {
  const { t } = useTranslation();
  const userId = useSelector(userIdSelector);
  const segmentId = userId.exportUserIdForAnalytics();

  return (
    <Body>
      <Row title={t("settings.developer.userId")} desc={segmentId} dataTestId="developer-user-id" />

      <Row title={t("settings.developer.debugApps")} desc={t("settings.developer.debugAppsDesc")}>
        <AllowDebugAppsToggle />
      </Row>

      <Row
        title={t("settings.developer.experimentalApps")}
        desc={t("settings.developer.experimentalAppsDesc")}
      >
        <AllowExperimentalAppsToggle />
      </Row>

      <Row
        title={t("settings.developer.mockAppUpdate")}
        desc={t("settings.developer.mockAppUpdateDesc")}
      >
        <MockAppUpdate />
      </Row>

      <Row title={t("settings.developer.catalogUrl")} desc={t("settings.developer.catalogUrlDesc")}>
        <CatalogProviderInput />
      </Row>

      <Row
        title={t("settings.developer.customCALRef")}
        desc={t("settings.developer.customCALRefDesc")}
      >
        <CustomCALRefInput />
      </Row>

      <Row
        title={t("settings.developer.enablePlatformDevTools")}
        desc={t("settings.developer.enablePlatformDevToolsDesc")}
      >
        <EnablePlatformDevToolsToggle />
      </Row>
      <Row
        title={t("settings.developer.analyticsConsole.title")}
        desc={t("settings.developer.analyticsConsole.desc")}
      >
        <EnableAnalyticsConsole />
      </Row>
      <Row
        title={t("settings.developer.themeConsole.title")}
        desc={t("settings.developer.themeConsole.desc")}
      >
        <EnableThemeConsole />
      </Row>
      <RunLocalAppButton />
      <CustomLockScreenTester />
      <CustomLockScreenToggle />
      <FeatureFlagsSettings />
      <CoinConfigSettings />
      {__DEV__ && <EnvVariableOverride />}
      <Row
        title={t("settings.developer.enableCountervaluesStaging")}
        desc={t("settings.developer.enableCountervaluesStagingDesc")}
      >
        <EnableCountervaluesStagingToggle />
      </Row>
      <Row
        title={t("settings.developer.enableMockServerTransport")}
        desc={t("settings.developer.enableMockServerTransportDesc")}
      >
        <EnableMockServerTransportToggle />
      </Row>
      <RecoverUpsellRow />

      <Row
        title={t("settings.developer.openOnboardingAppInstallDebug")}
        desc={t("settings.developer.openOnboardingAppInstallDebugDesc")}
      >
        <OnboardingAppInstallDebugButton />
      </Row>
      <LottieTester />
      <PostOnboardingHubTester />
      <ExchangeDeveloperMode />
      <ExchangeTestPartnerMode />

      <BrazeTools />

      {__DEV__ && (
        <Row
          title={t("settings.developer.debugReactQuery")}
          desc={t("settings.developer.debugReactQueryDesc")}
        >
          <AllowDebugReactQueryToggle />
        </Row>
      )}
      <OpenDevToolsRow />
      <FeaturesAndFlowsDevTool />
      <AnalyticsConsentOptInDevTool />
      <GenericAwarenessModalDevTool />
      <DeviceSimulationDevTool />
      <LargeScreenUpsellDevTool />
      <InfoStateDevTool />
      <DeviceActionContentDevTool />
      <DeviceIntentExecutorDevTool />
      <MockAccountGeneratorSection />
      <AppJsonImporter />
    </Body>
  );
};
const SectionDeveloper = () => (
  <>
    <TrackScreen category="Settings" name="Developer" />
    <Routes>
      <Route path="custom-locksscreen-assets" element={<CustomLockScreenAssets />} />
      <Route
        path="analytics-consent-opt-in-qa"
        element={
          <DeveloperQaScreen title="Analytics consent QA">
            <AnalyticsConsentOptInDevScreen />
          </DeveloperQaScreen>
        }
      />
      <Route
        path="generic-awareness-modal-qa"
        element={
          <DeveloperQaScreen title="Generic awareness modal — QA">
            <GenericAwarenessModalDevScreen />
          </DeveloperQaScreen>
        }
      />
      <Route
        path="large-screen-upsell-qa"
        element={
          <DeveloperQaScreen title="Large-screen upsell">
            <LargeScreenUpsellQa />
          </DeveloperQaScreen>
        }
      />
      <Route path="custom-lock-screen-qa" element={<LegacyCustomLockScreenToolRoute />} />
      <Route path="mock-accounts-qa" element={<LegacyMockAccountsToolRoute />} />
      <Route
        path="info-state-qa"
        element={
          <DeveloperQaScreen title="InfoState playground" testId="info-state-dev-screen">
            <InfoStateDevScreen />
          </DeveloperQaScreen>
        }
      />
      <Route
        path="device-action-content-qa"
        element={
          <DeveloperQaScreen
            title="DeviceActionContent playground"
            testId="device-action-content-dev-screen"
          >
            <DeviceActionContentDevScreen />
          </DeveloperQaScreen>
        }
      />
      <Route
        path="device-intent-executor-qa"
        element={
          <DeveloperQaScreen
            title="Device Intent Executor playground"
            testId="device-intent-executor-dev-screen"
          >
            <DeviceIntentExecutorDevScreen />
          </DeveloperQaScreen>
        }
      />
      <Route path="os-updates-qa" element={<OsUpdatesDebugHub />} />
      <Route path="os-updates-qa/gallery" element={<OsUpdateGallery />} />
      <Route path="os-updates-qa/orchestrator" element={<OsUpdatesOrchestratorDebug />} />
      <Route path="*" element={<Default />} />
    </Routes>
  </>
);
export default SectionDeveloper;
