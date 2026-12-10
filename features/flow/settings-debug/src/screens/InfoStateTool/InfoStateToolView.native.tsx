import React from "react";
import { ScrollView } from "react-native";
import { BottomSheetHeader, BottomSheetView, Box, Button, Text } from "@ledgerhq/lumen-ui-rnative";
import { Search } from "@ledgerhq/lumen-ui-rnative/symbols";
import { InfoState } from "@shared/ui-info-state";
import { QueuedBottomSheet } from "@shared/ui-queued-bottom-sheet";
import { INFO_STATE_TOOL_TEST_IDS } from "./infoStateToolTestIds";
import type {
  InfoStateControlSectionViewProps,
  InfoStatePreviewViewProps,
  InfoStateToolViewProps,
} from "./InfoStateTool.types";

const cardStyle = {
  backgroundColor: "surface",
  borderRadius: "md",
  gap: "s16",
  padding: "s16",
  width: "full",
} as const;

const controlsRowStyle = { flexDirection: "row", flexWrap: "wrap", gap: "s8" } as const;

const illustrationPlaceholderStyle = {
  backgroundColor: "muted",
  borderRadius: "sm",
  height: "full",
  width: "full",
} as const;

function ControlSection({ title, controls }: InfoStateControlSectionViewProps) {
  return (
    <Box lx={{ gap: "s8" }}>
      <Text typography="body2" lx={{ color: "muted" }}>
        {title}
      </Text>
      <Box lx={controlsRowStyle}>
        {controls.map(({ id, label, selected, onPress }) => (
          <Button key={id} appearance={selected ? "base" : "gray"} size="sm" onPress={onPress}>
            {label}
          </Button>
        ))}
      </Box>
    </Box>
  );
}

function PreviewInfoState({
  preset,
  content,
  testID,
}: Pick<InfoStatePreviewViewProps, "preset" | "content" | "testID">) {
  switch (preset) {
    case "illustration":
      return (
        <InfoState
          {...content}
          preset="illustration"
          illustration={<Box lx={illustrationPlaceholderStyle} />}
          testID={testID}
        />
      );
    case "spot":
      return <InfoState {...content} preset="spot" spotProps={{ icon: Search }} testID={testID} />;
    case "success":
      return <InfoState {...content} preset="success" testID={testID} />;
    case "error":
      return <InfoState {...content} preset="error" testID={testID} />;
    case "info":
      return <InfoState {...content} preset="info" testID={testID} />;
    case "text":
      return <InfoState {...content} preset="text" testID={testID} />;
  }
}

function PreviewSheet({
  open,
  onOpenChange,
  preset,
  content,
  containerTestID,
  testID,
  bottomInset,
}: InfoStatePreviewViewProps & Readonly<{ bottomInset: number }>) {
  return (
    <QueuedBottomSheet
      isRequestingToBeOpened={open}
      onClose={() => onOpenChange(false)}
      hideHandle
      enableDynamicSizing
      testID={containerTestID}
    >
      <BottomSheetView style={{ paddingBottom: bottomInset }}>
        <BottomSheetHeader />
        <PreviewInfoState preset={preset} content={content} testID={testID} />
      </BottomSheetView>
    </QueuedBottomSheet>
  );
}

export function InfoStateToolView({
  intro,
  controlsTitle,
  sections,
  openPreview,
  openCyclePreview,
  preview,
  cyclePreview,
  sheetBottomInset = 0,
  testID,
}: InfoStateToolViewProps) {
  return (
    <>
      <ScrollView contentContainerStyle={{ padding: 16 }} testID={testID}>
        <Box lx={{ gap: "s8", marginBottom: "s24" }}>
          <Text typography="body2" lx={{ color: "muted" }}>
            {intro}
          </Text>
        </Box>
        <Box lx={cardStyle}>
          <Text typography="body2SemiBold" lx={{ color: "base" }}>
            {controlsTitle}
          </Text>

          {sections.map(section => (
            <ControlSection key={section.title} {...section} />
          ))}

          <Button
            appearance="base"
            size="lg"
            onPress={openPreview.onPress}
            testID={INFO_STATE_TOOL_TEST_IDS.openPreview}
          >
            {openPreview.label}
          </Button>

          <Button
            appearance="gray"
            size="lg"
            onPress={openCyclePreview.onPress}
            testID={INFO_STATE_TOOL_TEST_IDS.openCyclePreview}
          >
            {openCyclePreview.label}
          </Button>
        </Box>
      </ScrollView>

      <PreviewSheet {...preview} bottomInset={sheetBottomInset} />
      <PreviewSheet {...cyclePreview} bottomInset={sheetBottomInset} />
    </>
  );
}
