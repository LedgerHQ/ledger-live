import React from "react";
import { Box, Button, Text } from "@ledgerhq/lumen-ui-rnative";
import { useTheme } from "@ledgerhq/lumen-ui-rnative/styles";
import { TrackScreen } from "@shared/analytics-react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Glow } from "@shared/ui-glow/native";
import { KARAOKE_GLOW_SIZE, KaraokeGlow } from "@shared/ui-karaoke/native";
import { Lottie, resolveLottieSource } from "../../components/Lottie/Lottie";
import { DeviceOnboardingCloseBar } from "../../components/CloseBar/CloseBar";
import { checksAnimationSources } from "../Checks/checksAnimations";
import { syncOfferTestIds } from "../../testIds";
import type { SyncOfferViewProps } from "./types";
import darkCloudSyncAnimation from "./animations/dark/cloud-sync.lottie";
import lightCloudSyncAnimation from "./animations/light/cloud-sync.lottie";

const illustrationHeight = 200;
const illustrationSize = 96;
const cloudSyncSources = {
  light: resolveLottieSource(lightCloudSyncAnimation),
  dark: resolveLottieSource(darkCloudSyncAnimation),
};
const successSources = {
  light: checksAnimationSources.light.success,
  dark: checksAnimationSources.dark.success,
};
const loadingSources = {
  light: checksAnimationSources.light.loading,
  dark: checksAnimationSources.dark.loading,
};

type AnimationSources = typeof successSources;

function useOfferTheme() {
  const { colorScheme } = useTheme();
  return colorScheme === "dark" ? "dark" : "light";
}

function OfferGlow() {
  const { theme, colorScheme } = useTheme();
  return (
    <Glow
      testID={syncOfferTestIds.glow}
      showTop
      canvasColor={theme.colors.bg.canvas}
      params={KARAOKE_GLOW_SIZE}
      fallback={
        <KaraokeGlow
          isAtBottom={false}
          delayMs={0}
          isLight={colorScheme === "light"}
          hasAction={false}
        />
      }
    />
  );
}

function OfferLayout({
  showGlow,
  title,
  closeLabel,
  hasExperimentalHeader,
  onQuit,
  sources,
  loop,
  body,
  footer,
  trailing,
}: Readonly<{
  showGlow: boolean;
  title: string;
  closeLabel: string;
  hasExperimentalHeader: boolean;
  onQuit: () => void;
  sources: AnimationSources;
  loop: boolean;
  body?: React.ReactNode;
  footer?: React.ReactNode;
  trailing?: React.ReactNode;
}>) {
  const theme = useOfferTheme();
  const { bottom: bottomInset } = useSafeAreaInsets();

  return (
    <Box testID={syncOfferTestIds.screen} lx={{ flex: 1, backgroundColor: "canvas" }}>
      {showGlow ? <OfferGlow /> : null}
      <Box lx={{ flex: 1, gap: "s24" }}>
        <DeviceOnboardingCloseBar
          label={closeLabel}
          testID={syncOfferTestIds.quit}
          onPress={onQuit}
          hasExperimentalHeader={hasExperimentalHeader}
        />
        <Box
          lx={{ alignItems: "center", justifyContent: "center", minHeight: "s72", flexShrink: 1 }}
          style={{ height: illustrationHeight }}
        >
          <Lottie
            key={theme}
            source={sources[theme]}
            loop={loop}
            style={{ width: illustrationSize, height: illustrationSize }}
          />
        </Box>
        <Box lx={{ flexGrow: 1, gap: "s8", paddingHorizontal: "s16", paddingBottom: "s16" }}>
          <Text typography="heading3SemiBold" lx={{ color: "base", textAlign: "center" }}>
            {title}
          </Text>
          {body}
        </Box>
        {footer ? (
          <Box lx={{ paddingHorizontal: "s16" }} style={{ paddingBottom: bottomInset }}>
            {footer}
          </Box>
        ) : null}
      </Box>
      {trailing}
    </Box>
  );
}

function SyncOfferSuccess({
  showGlow,
  screenTracking,
  title,
  continueLabel,
  closeLabel,
  hasExperimentalHeader,
  onContinue,
  onQuit,
}: Extract<SyncOfferViewProps, { phase: "success" }>) {
  return (
    <OfferLayout
      showGlow={showGlow}
      title={title}
      closeLabel={closeLabel}
      hasExperimentalHeader={hasExperimentalHeader}
      onQuit={onQuit}
      sources={successSources}
      loop={false}
      trailing={screenTracking ? <TrackScreen {...screenTracking} /> : null}
      footer={
        <Button
          appearance="base"
          size="lg"
          isFull
          testID={syncOfferTestIds.continue}
          onPress={onContinue}
        >
          {continueLabel}
        </Button>
      }
    />
  );
}

function SyncOfferSynchronizing({
  showGlow,
  title,
  closeLabel,
  hasExperimentalHeader,
  onQuit,
}: Extract<SyncOfferViewProps, { phase: "synchronizing" }>) {
  return (
    <OfferLayout
      showGlow={showGlow}
      title={title}
      closeLabel={closeLabel}
      hasExperimentalHeader={hasExperimentalHeader}
      onQuit={onQuit}
      sources={loadingSources}
      loop
    />
  );
}

function SyncOfferPrompt({
  showGlow,
  screenTracking,
  title,
  description,
  learnMoreLabel,
  activateLabel,
  skipLabel,
  closeLabel,
  hasExperimentalHeader,
  onActivate,
  onOpenSkip,
  onLearnMore,
  onQuit,
  skipDrawer,
  renderSkipLedgerSync,
}: Extract<SyncOfferViewProps, { phase: "offer" }>) {
  return (
    <OfferLayout
      showGlow={showGlow}
      title={title}
      closeLabel={closeLabel}
      hasExperimentalHeader={hasExperimentalHeader}
      onQuit={onQuit}
      sources={cloudSyncSources}
      loop
      body={
        <Text typography="body2" lx={{ color: "muted", textAlign: "center" }}>
          {description}
          {"\n\n"}
          <Text
            typography="body2"
            accessibilityRole="link"
            testID={syncOfferTestIds.learnMore}
            onPress={onLearnMore}
            style={{ textDecorationLine: "underline" }}
          >
            {learnMoreLabel}
          </Text>
        </Text>
      }
      footer={
        <Box lx={{ gap: "s16" }}>
          <Button
            appearance="base"
            size="lg"
            isFull
            testID={syncOfferTestIds.activate}
            onPress={onActivate}
          >
            {activateLabel}
          </Button>
          <Button
            appearance="transparent"
            size="lg"
            isFull
            testID={syncOfferTestIds.skip}
            onPress={onOpenSkip}
          >
            {skipLabel}
          </Button>
        </Box>
      }
      trailing={
        <>
          {screenTracking ? <TrackScreen {...screenTracking} /> : null}
          {renderSkipLedgerSync({
            isOpen: skipDrawer.isOpen,
            onClose: skipDrawer.onClose,
            onClosePressed: skipDrawer.onClosePressed,
            onActivate: skipDrawer.onActivate,
            onSkip: skipDrawer.onSkip,
            trackingProps: skipDrawer.trackingProps,
          })}
        </>
      }
    />
  );
}

export function SyncOfferView(props: SyncOfferViewProps) {
  if (props.phase === "success") return <SyncOfferSuccess {...props} />;
  if (props.phase === "synchronizing") return <SyncOfferSynchronizing {...props} />;
  return <SyncOfferPrompt {...props} />;
}
