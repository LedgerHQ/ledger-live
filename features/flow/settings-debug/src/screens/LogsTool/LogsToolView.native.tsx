import React from "react";
import { FlatList } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Box, Divider, IconButton, SearchInput, Tag, Text } from "@ledgerhq/lumen-ui-rnative";
import { Share } from "@ledgerhq/lumen-ui-rnative/symbols";
import type { useLogsToolViewModel } from "./useLogsToolViewModel";

const MONOSPACE = { fontFamily: "Menlo" } as const;

export function LogsToolView({
  filterPlaceholder,
  empty,
  exportLabel,
  filter,
  onFilterChange,
  rows,
  onExport,
}: ReturnType<typeof useLogsToolViewModel>) {
  const { bottom: bottomInset } = useSafeAreaInsets();
  return (
    <Box lx={{ flex: 1 }}>
      <Box lx={{ flexDirection: "row", alignItems: "center", gap: "s8", padding: "s16" }}>
        <Box lx={{ flex: 1 }}>
          <SearchInput
            value={filter}
            maxLength={100}
            onChangeText={onFilterChange}
            placeholder={filterPlaceholder}
          />
        </Box>
        <IconButton
          appearance="gray"
          icon={Share}
          accessibilityLabel={exportLabel}
          onPress={onExport}
        />
      </Box>
      <FlatList
        data={rows}
        keyExtractor={row => row.id}
        contentContainerStyle={{ paddingBottom: bottomInset }}
        ItemSeparatorComponent={Divider}
        ListEmptyComponent={
          <Box lx={{ alignItems: "center", padding: "s16" }}>
            <Text typography="body2" lx={{ color: "muted" }}>
              {empty}
            </Text>
          </Box>
        }
        renderItem={({ item }) => (
          <Box lx={{ paddingHorizontal: "s16", paddingVertical: "s12", gap: "s8" }}>
            <Box
              lx={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}
            >
              <Tag appearance="gray" size="sm" label={item.type} />
              <Text typography="body3" lx={{ color: "muted" }}>
                {item.time}
              </Text>
            </Box>
            <Text typography="body3" selectable lx={{ color: "base" }} style={MONOSPACE}>
              {item.message}
            </Text>
            {item.data ? (
              <Text typography="body3" selectable lx={{ color: "muted" }} style={MONOSPACE}>
                {item.data}
              </Text>
            ) : null}
          </Box>
        )}
      />
    </Box>
  );
}
