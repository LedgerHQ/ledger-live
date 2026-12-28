import React, { useCallback } from "react";
import { useNavigation } from "@react-navigation/native";
import { Box } from "@ledgerhq/lumen-ui-rnative";
import { HiddenSettingsProvider, SettingsPortProvider } from "@features/flow-settings";
import { SettingsScrollView } from "@features/flow-settings/native";
import type { DebugSectionId } from "@features/flow-settings-debug";
import { AssetManagement } from "@features/flow-settings-asset-management";
import { General } from "@features/flow-settings-general/native";
import { NotificationsSettings } from "@features/flow-settings-notifications";
import { Privacy } from "@features/flow-settings-privacy";
import { Security } from "@features/flow-settings-security";
import { TrackScreen } from "@shared/analytics-react";
import { ScreenName } from "~/const";
import type {
  StackNavigatorProps,
  StackNavigatorNavigation,
} from "~/components/RootNavigator/types/helpers";
import type { SettingsNavigatorStackParamList } from "~/components/RootNavigator/types/SettingsNavigator";
import { LedgerSyncActivationDrawer } from "../components/LedgerSyncActivationDrawer";
import { useIsDebugVisible } from "../hooks/useIsDebugVisible";
import { useSectionRowsToHide } from "../hooks/useSectionRowsToHide";
import { MobileSettingsPortProvider } from "../MobileSettingsPortProvider";
import { useNotificationsSettingsAdapter } from "../sections/notifications";
import { AboutSection } from "../sections/about/AboutSection";
import { usePrivacySettingsAdapter } from "../sections/privacy";
import { DebugSection } from "../sections/debug/DebugSection";
import { DeveloperSection } from "../sections/developer/DeveloperSection";

type SettingsSectionScreenProps = StackNavigatorProps<
  SettingsNavigatorStackParamList,
  ScreenName.SettingsSection
>;

type MobileSettingsSectionId =
  SettingsNavigatorStackParamList[ScreenName.SettingsSection]["section"];

function NotificationsSection() {
  const port = useNotificationsSettingsAdapter();
  return (
    <SettingsPortProvider value={port}>
      <NotificationsSettings testID="settings-notifications" />
    </SettingsPortProvider>
  );
}

function PrivacySection() {
  const port = usePrivacySettingsAdapter();
  return (
    <SettingsPortProvider value={port}>
      <TrackScreen category="Settings" name="Privacy" />
      <Privacy testID="settings-privacy" />
    </SettingsPortProvider>
  );
}

function AssetManagementSection() {
  const navigation = useNavigation<StackNavigatorNavigation<SettingsNavigatorStackParamList>>();
  const onOpenAssetSettings = useCallback(
    () => navigation.navigate(ScreenName.SettingsAssetSettings),
    [navigation],
  );

  return (
    <MobileSettingsPortProvider>
      <AssetManagement
        testID="settings-asset-management"
        onOpenAssetSettings={onOpenAssetSettings}
      />
    </MobileSettingsPortProvider>
  );
}

function GatedDebugSection({ debugSection }: Readonly<{ debugSection?: DebugSectionId }>) {
  const isDebugVisible = useIsDebugVisible();
  return isDebugVisible ? <DebugSection debugSection={debugSection} /> : null;
}

function GatedDeveloperSection() {
  const isDeveloperVisible = useIsDebugVisible();
  return isDeveloperVisible ? <DeveloperSection /> : null;
}

function SectionContent({
  section,
  debugSection,
}: Readonly<{ section: MobileSettingsSectionId; debugSection?: DebugSectionId }>) {
  switch (section) {
    case "general":
      return (
        <MobileSettingsPortProvider>
          <General testID="settings-general" />
          <LedgerSyncActivationDrawer />
        </MobileSettingsPortProvider>
      );
    case "assetManagement":
      return <AssetManagementSection />;
    case "security":
      return (
        <MobileSettingsPortProvider>
          <Security testID="settings-security" />
        </MobileSettingsPortProvider>
      );
    case "notifications":
      return <NotificationsSection />;
    case "about":
      return <AboutSection />;
    case "privacy":
      return <PrivacySection />;
    case "developer":
      return <GatedDeveloperSection />;
    case "debug":
      return <GatedDebugSection debugSection={debugSection} />;
    default:
      return null;
  }
}

/** Shows the content of each section that has landed; the others stay empty. */
export function SettingsSectionContent({
  section,
  debugSection,
}: Readonly<{ section: MobileSettingsSectionId; debugSection?: DebugSectionId }>) {
  const rowsToHide = useSectionRowsToHide();

  return (
    <HiddenSettingsProvider rowsToHide={rowsToHide}>
      <SettingsScrollView testID={`settings-section-${section}`}>
        <Box lx={{ paddingHorizontal: "s8" }}>
          <SectionContent section={section} debugSection={debugSection} />
        </Box>
      </SettingsScrollView>
    </HiddenSettingsProvider>
  );
}

export function SettingsSectionScreen({ route }: SettingsSectionScreenProps) {
  const { section, debugSection } = route.params;
  return <SettingsSectionContent section={section} debugSection={debugSection} />;
}
