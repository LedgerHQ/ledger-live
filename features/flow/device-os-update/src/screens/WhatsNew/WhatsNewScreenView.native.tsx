import React from "react";
import { ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Banner,
  Box,
  Button,
  Link,
  NavBar,
  NavBarBackButton,
  Text,
} from "@ledgerhq/lumen-ui-rnative";
import { Trans, useTranslation } from "@shared/i18n";
import { LedgerOsLogo } from "../../components/LedgerOsLogo/LedgerOsLogo";
import type { WhatsNewScreenViewProps } from "./useWhatsNewScreenViewModel";

export function WhatsNewScreenView({
  name,
  releaseNotes,
  onPressStart,
  onPressBack,
  onPressReleaseNotes,
}: Readonly<WhatsNewScreenViewProps>) {
  const { t } = useTranslation();
  const { top: topInset, bottom: bottomInset } = useSafeAreaInsets();

  return (
    <Box lx={{ flex: 1 }} style={{ paddingTop: topInset }} testID="os-update-whats-new-screen">
      <NavBar density="compact">
        <NavBarBackButton onPress={onPressBack} testID="os-update-whats-new-back-button" />
      </NavBar>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 24 }}>
        <Box lx={{ alignItems: "center", gap: "s16", marginBottom: "s32" }}>
          <LedgerOsLogo />
          <Box lx={{ alignItems: "center", gap: "s4" }}>
            <Text typography="body3" lx={{ color: "muted" }}>
              <Trans i18nKey="osUpdates.whatsNew.productName" />
            </Text>
            <Text typography="heading4SemiBold" lx={{ color: "base" }}>
              <Trans i18nKey="osUpdates.whatsNew.version" values={{ version: name }} />
            </Text>
          </Box>
        </Box>
        <Banner
          appearance="info"
          description={t("osUpdates.whatsNew.banner")}
          lx={{ marginBottom: "s32" }}
        />
        <Text typography="heading3SemiBold" lx={{ color: "base", marginBottom: "s16" }}>
          <Trans i18nKey="osUpdates.whatsNew.title" />
        </Text>
        {releaseNotes}
        <Box lx={{ marginTop: "s16" }}>
          <Link
            appearance="base"
            isExternal
            onPress={onPressReleaseNotes}
            testID="os-update-whats-new-release-notes-link"
          >
            <Trans i18nKey="osUpdates.whatsNew.releaseNotes" />
          </Link>
        </Box>
      </ScrollView>
      <Box
        lx={{ paddingHorizontal: "s16", paddingTop: "s16" }}
        style={{ paddingBottom: bottomInset + 16 }}
      >
        <Button
          size="lg"
          appearance="base"
          isFull
          onPress={onPressStart}
          testID="os-update-whats-new-start-button"
        >
          <Trans i18nKey="osUpdates.whatsNew.start" />
        </Button>
      </Box>
    </Box>
  );
}
