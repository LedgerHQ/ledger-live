import React from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "@shared/i18n";
import { FloatingButton } from "@shared/ui-floating-button";
import { Box, IconButton, Tag } from "@ledgerhq/lumen-ui-rnative";
import { Chart5 } from "@ledgerhq/lumen-ui-rnative/symbols";
import type { AnalyticsConsoleViewProps } from "./AnalyticsConsoleView.types";
import { ConsoleHeader } from "./components/ConsoleHeader";
import { EventList } from "./components/EventList";

export function AnalyticsConsoleView({
  visibility,
  showVisibilityPill,
  showExtraProps,
  hideSyncEvents,
  searchQuery,
  sourceFilter,
  filteredItems,
  totalCount,
  trackingEnabled,
  trackingDisabledReason,
  testID,
  setShowExtraProps,
  setHideSyncEvents,
  setSearchQuery,
  setSourceFilter,
  onClearEvents,
  onToggleVisibility,
  onCloseConsole,
}: AnalyticsConsoleViewProps) {
  const { t } = useTranslation();
  const { top, bottom } = useSafeAreaInsets();
  const isOpaque = visibility === "opaque";
  const isHidden = visibility === "hidden";

  return (
    <>
      {!isHidden ? (
        <View
          testID={testID}
          pointerEvents={isOpaque ? "auto" : "none"}
          style={[styles.overlay, isOpaque ? styles.overlayOpaque : styles.overlayTransparent]}
        >
          <Box
            lx={{
              flex: 1,
              backgroundColor: "canvasSheet",
              borderBottomWidth: "s1",
              borderBottomColor: "mutedSubtle",
            }}
            style={isOpaque ? undefined : styles.transparentSurface}
          >
            <View
              style={[styles.safeArea, { paddingTop: top, paddingBottom: isOpaque ? bottom : 0 }]}
            >
              {isOpaque ? (
                <ConsoleHeader
                  filteredCount={filteredItems.length}
                  totalCount={totalCount}
                  searchQuery={searchQuery}
                  sourceFilter={sourceFilter}
                  showExtraProps={showExtraProps}
                  hideSyncEvents={hideSyncEvents}
                  trackingEnabled={trackingEnabled}
                  trackingDisabledReason={trackingDisabledReason}
                  onSearchChange={setSearchQuery}
                  onSourceFilterChange={setSourceFilter}
                  onShowExtraPropsChange={setShowExtraProps}
                  onHideSyncEventsChange={setHideSyncEvents}
                  onClearEvents={onClearEvents}
                  onClose={onCloseConsole}
                />
              ) : null}
              <EventList
                items={filteredItems}
                totalCount={totalCount}
                showExtraProps={showExtraProps}
              />
            </View>
          </Box>
        </View>
      ) : null}

      {showVisibilityPill ? (
        <View pointerEvents="none" style={[styles.visibilityPill, { bottom: bottom + 24 }]}>
          <Tag
            size="md"
            appearance="base"
            label={t("settings.debug.analyticsConsole.visibility.pill", {
              mode: t(`settings.debug.analyticsConsole.visibility.${visibility}`),
            })}
          />
        </View>
      ) : null}

      <FloatingButton>
        <IconButton
          appearance="base"
          size="sm"
          icon={Chart5}
          accessibilityLabel={t("settings.debug.analyticsConsole.actions.toggleVisibility")}
          onPress={onToggleVisibility}
        />
      </FloatingButton>
    </>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: "absolute",
    top: 0,
    start: 0,
    end: 0,
    zIndex: 998,
    overflow: "hidden",
  },
  overlayOpaque: {
    bottom: 0,
  },
  overlayTransparent: {
    bottom: "40%",
  },
  transparentSurface: {
    opacity: 0.5,
  },
  safeArea: {
    flex: 1,
  },
  visibilityPill: {
    position: "absolute",
    alignSelf: "center",
    zIndex: 999,
  },
});
