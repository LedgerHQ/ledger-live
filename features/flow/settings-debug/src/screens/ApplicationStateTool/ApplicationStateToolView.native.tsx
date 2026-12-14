import React from "react";
import { ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Banner, Box, Button, Divider, IconButton } from "@ledgerhq/lumen-ui-rnative";
import { Share, Warning } from "@ledgerhq/lumen-ui-rnative/symbols";
import { QueuedBottomSheet } from "@shared/ui-queued-bottom-sheet";
import { StateNode } from "./components/StateNode/StateNode";
import { StateValueEditor } from "./components/StateValueEditor";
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
}: Readonly<ReturnType<typeof useApplicationStateToolViewModel>>) {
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
        snapPoints="fullWithOffset"
        footer={
          <Box lx={{ paddingHorizontal: "s16" }}>
            <Button appearance="base" isFull disabled={!hasChanges} onPress={onConfirm}>
              {confirm}
            </Button>
          </Box>
        }
      >
        <StateValueEditor
          warning={invalidValueWarning}
          draft={draft}
          onDraftChange={onDraftChange}
        />
      </QueuedBottomSheet>
    </Box>
  );
}
