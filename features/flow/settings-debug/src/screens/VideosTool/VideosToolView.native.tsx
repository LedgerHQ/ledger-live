import React from "react";
import { Modal } from "react-native";
import { Box, IconButton, Pressable, Text } from "@ledgerhq/lumen-ui-rnative";
import { ChevronLeft, ChevronRight } from "@ledgerhq/lumen-ui-rnative/symbols";
import { SettingsRow, SettingsSection } from "@features/flow-settings";
import type { useVideosToolViewModel } from "./useVideosToolViewModel";

export function VideosToolView({
  video,
  fullScreenHint,
  keyRow,
  resizeRow,
  previous,
  next,
  isFirst,
  isLast,
  onPrevious,
  onNext,
  isFullScreen,
  onOpenFullScreen,
  onCloseFullScreen,
}: Readonly<ReturnType<typeof useVideosToolViewModel>>) {
  return (
    <Box lx={{ gap: "s16" }}>
      <Text typography="body2" lx={{ color: "muted", paddingHorizontal: "s16" }}>
        {fullScreenHint}
      </Text>
      <Modal
        visible={isFullScreen}
        transparent
        animationType="fade"
        onRequestClose={onCloseFullScreen}
      >
        <Pressable lx={{ flex: 1, backgroundColor: "black" }} onPress={onCloseFullScreen}>
          {video}
        </Pressable>
      </Modal>
      <Pressable
        lx={{ marginHorizontal: "s16", borderRadius: "md", overflow: "hidden" }}
        style={{ aspectRatio: 1 }}
        onPress={onOpenFullScreen}
      >
        {video}
      </Pressable>
      <Box
        lx={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: "s16" }}
      >
        <IconButton
          appearance="gray"
          icon={ChevronLeft}
          accessibilityLabel={previous}
          disabled={isFirst}
          onPress={onPrevious}
        />
        <IconButton
          appearance="gray"
          icon={ChevronRight}
          accessibilityLabel={next}
          disabled={isLast}
          onPress={onNext}
        />
      </Box>
      <SettingsSection>
        <SettingsRow {...keyRow} />
        <SettingsRow {...resizeRow} />
      </SettingsSection>
    </Box>
  );
}
