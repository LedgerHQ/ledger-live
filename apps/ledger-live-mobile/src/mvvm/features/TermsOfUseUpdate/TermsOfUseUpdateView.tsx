import React, { ReactNode } from "react";
import { ScrollView } from "react-native";
import {
  BottomSheetHeader,
  BottomSheetView,
  Box,
  Button,
  ContentBanner,
  ContentBannerContent,
  Divider,
  Link,
  Text,
} from "@ledgerhq/lumen-ui-rnative";
import { ExternalLink } from "@ledgerhq/lumen-ui-rnative/symbols";
import { QueuedBottomSheet } from "@shared/ui-queued-bottom-sheet";
import type { useTermsOfUseUpdateViewModel } from "./useTermsOfUseUpdateViewModel";

const Description = ({ children }: { children: ReactNode }) => (
  <Text typography="body2" lx={{ color: "muted" }}>
    {children}
  </Text>
);

const Update = ({ children }: { children: ReactNode }) => (
  <Box lx={{ flexDirection: "row", gap: "s8" }}>
    <Description>{"•"}</Description>
    <Box lx={{ flex: 1 }}>
      <Description>{children}</Description>
    </Box>
  </Box>
);

export function TermsOfUseUpdateView({
  isOpen,
  labels,
  onOpenTerms,
  onAccept,
}: Readonly<ReturnType<typeof useTermsOfUseUpdateViewModel>>) {
  return (
    <QueuedBottomSheet
      noCloseButton
      preventBackdropClick
      enablePanDownToClose={false}
      enableDynamicSizing
      isRequestingToBeOpened={isOpen}
    >
      <BottomSheetView>
        <BottomSheetHeader title={labels.title} />
        <ScrollView showsVerticalScrollIndicator={false}>
          <Box lx={{ paddingHorizontal: "s16", gap: "s16" }}>
            <Box lx={{ gap: "s16" }}>
              <Description>{labels.intro}</Description>
              <Box lx={{ gap: "s8" }}>
                {labels.bulletPoints.map(bulletPoint => (
                  <Update key={bulletPoint}>{bulletPoint}</Update>
                ))}
              </Box>
              <Description>{labels.agreement}</Description>
            </Box>

            <ContentBanner>
              <ContentBannerContent>
                <Link appearance="accent" icon={ExternalLink} onPress={onOpenTerms}>
                  {labels.link}
                </Link>
              </ContentBannerContent>
            </ContentBanner>
            <Divider />
            <Button appearance="base" size="lg" isFull onPress={onAccept}>
              {labels.cta}
            </Button>
          </Box>
        </ScrollView>
      </BottomSheetView>
    </QueuedBottomSheet>
  );
}
