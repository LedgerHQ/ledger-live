import React from "react";
import { ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Banner,
  BottomSheetHeader,
  BottomSheetView,
  Box,
  Button,
  Divider,
  IconButton,
  TextInput,
} from "@ledgerhq/lumen-ui-rnative";
import { Share, Warning } from "@ledgerhq/lumen-ui-rnative/symbols";
import { QueuedBottomSheet } from "@shared/ui-queued-bottom-sheet";
import { StateNode } from "./components/StateNode";
import type { useApplicationStateToolViewModel } from "./useApplicationStateToolViewModel";

export function ApplicationStateToolView({
  info,
  infoAppearance,
  confirm,
  restore,
  exportLabel,
  debugLabel,
  invalidValueWarning,
  modifiedState,
  hasChanges,
  isEditorOpen,
  draft,
  onEdit,
  onDraftChange,
  onConfirm,
  onRestore,
  onExport,
  onDebug,
}: ReturnType<typeof useApplicationStateToolViewModel>) {
  const { bottom: bottomInset } = useSafeAreaInsets();
  return (
    <Box lx={{ flex: 1 }}>
      <Box lx={{ padding: "s16", gap: "s16" }}>
        <Banner appearance={infoAppearance} title={info} />
        <Box lx={{ flexDirection: "row", alignItems: "center", gap: "s8" }}>
          <Box lx={{ flex: 1 }}>
            <Button appearance="accent" isFull disabled={!hasChanges} onPress={onConfirm}>
              {confirm}
            </Button>
          </Box>
          <Box lx={{ flex: 1 }}>
            <Button appearance="gray" isFull disabled={!hasChanges} onPress={onRestore}>
              {restore}
            </Button>
          </Box>
          <IconButton
            appearance="gray"
            icon={Share}
            accessibilityLabel={exportLabel}
            onPress={onExport}
          />
          {onDebug ? (
            <IconButton
              appearance="gray"
              icon={Warning}
              accessibilityLabel={debugLabel}
              onPress={onDebug}
            />
          ) : null}
        </Box>
      </Box>
      <Divider />
      <ScrollView contentContainerStyle={{ paddingBottom: bottomInset }}>
        <StateNode data={modifiedState} onEdit={onEdit} />
      </ScrollView>
      <QueuedBottomSheet
        isRequestingToBeOpened={isEditorOpen}
        onClose={onRestore}
        enableDynamicSizing
      >
        <BottomSheetView style={{ paddingBottom: bottomInset + 24 }}>
          <BottomSheetHeader />
          <Box lx={{ paddingHorizontal: "s16", gap: "s16" }}>
            <Banner appearance="error" title={invalidValueWarning} />
            <TextInput
              value={draft}
              onChangeText={onDraftChange}
              autoFocus
              autoCorrect={false}
              selectTextOnFocus
              submitBehavior="blurAndSubmit"
            />
            <Button appearance="base" isFull disabled={!hasChanges} onPress={onConfirm}>
              {confirm}
            </Button>
          </Box>
        </BottomSheetView>
      </QueuedBottomSheet>
    </Box>
  );
}
