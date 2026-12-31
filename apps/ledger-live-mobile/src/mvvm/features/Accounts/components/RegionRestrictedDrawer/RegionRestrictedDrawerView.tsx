import React from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  BottomSheetHeader,
  BottomSheetView,
  Box,
  Button,
  Spinner,
} from "@ledgerhq/lumen-ui-rnative";
import { ExternalLink, Globe } from "@ledgerhq/lumen-ui-rnative/symbols";
import { QueuedBottomSheet, useBottomSheetBackgroundTone } from "@shared/ui-queued-bottom-sheet";
import { InfoState } from "@shared/ui-info-state";
import type { RegionRestrictedDrawerViewProps } from "./useRegionRestrictedDrawerViewModel";

function Content({ title, description }: { title: string; description: string }) {
  useBottomSheetBackgroundTone("info");

  return (
    <InfoState
      preset="spot"
      spotProps={{ icon: Globe }}
      size="hug"
      title={title}
      description={description}
      testID="region-restricted-drawer"
    />
  );
}

export function RegionRestrictedDrawerView({
  isOpen,
  isChecking,
  title,
  description,
  learnMoreLabel,
  closeLabel,
  onLearnMore,
  onPressClose,
  onDismiss,
}: RegionRestrictedDrawerViewProps) {
  const { bottom: bottomInset } = useSafeAreaInsets();

  return (
    <QueuedBottomSheet isRequestingToBeOpened={isOpen} onClose={onDismiss} enableDynamicSizing>
      <BottomSheetView style={{ paddingBottom: bottomInset + 24 }}>
        <BottomSheetHeader />
        {isChecking ? (
          <Box lx={{ alignItems: "center", paddingVertical: "s32" }}>
            <Spinner size={32} testID="region-check-loading" />
          </Box>
        ) : (
          <RestrictedContent
            title={title}
            description={description}
            learnMoreLabel={learnMoreLabel}
            closeLabel={closeLabel}
            onLearnMore={onLearnMore}
            onPressClose={onPressClose}
          />
        )}
      </BottomSheetView>
    </QueuedBottomSheet>
  );
}

type RestrictedContentProps = Pick<
  RegionRestrictedDrawerViewProps,
  "title" | "description" | "learnMoreLabel" | "closeLabel" | "onLearnMore" | "onPressClose"
>;

function RestrictedContent({
  title,
  description,
  learnMoreLabel,
  closeLabel,
  onLearnMore,
  onPressClose,
}: Readonly<RestrictedContentProps>) {
  return (
    <>
      <Content title={title} description={description} />
      <Box lx={{ gap: "s16", paddingHorizontal: "s16", width: "full" }}>
        <Button
          appearance="base"
          size="lg"
          isFull
          icon={ExternalLink}
          onPress={onLearnMore}
          testID="region-restricted-learn-more"
        >
          {learnMoreLabel}
        </Button>
        <Button
          appearance="gray"
          size="lg"
          isFull
          onPress={onPressClose}
          testID="region-restricted-close"
        >
          {closeLabel}
        </Button>
      </Box>
    </>
  );
}
