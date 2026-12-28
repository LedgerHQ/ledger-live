import React, { useCallback } from "react";
import { View } from "react-native";
import {
  Box,
  ListItem,
  ListItemContent,
  ListItemLeading,
  ListItemTitle,
  ListItemTrailing,
  Spinner,
  Text,
} from "@ledgerhq/lumen-ui-rnative";
import { MenuBurger } from "@ledgerhq/lumen-ui-rnative/symbols";
import { useTranslation } from "@shared/i18n";
import {
  SortableList,
  SortableListHandle,
  type SortableListMove,
  type SortableListRenderItemInfo,
} from "./components/SortableList/SortableList";
import { SortableListItemShadow } from "./components/SortableList/SortableListItemShadow";
import { CardAssetsManageFooter } from "./CardAssetsManageFooter";
import type { CardAssetRow, CardAssetsViewModel } from "./types";

type AssetRowProps = Readonly<{
  row: CardAssetRow;
  showHandle: boolean;
  isDragging: boolean;
  isReordering: boolean;
  reorderLabel: string;
  onMoveUp: () => void;
  onMoveDown: () => void;
}>;

function AssetRow({
  row,
  showHandle,
  isDragging,
  isReordering,
  reorderLabel,
  onMoveUp,
  onMoveDown,
}: AssetRowProps) {
  const { t } = useTranslation();
  const backgroundColor = isDragging ? "surfacePressed" : "surface";

  return (
    // Gutter + gap outside the shadow: the dragged row casts it full-bleed otherwise.
    <Box lx={{ paddingHorizontal: "s12", paddingBottom: "s2" }}>
      <SortableListItemShadow opacity={0.16} radius={12} elevation={6}>
        <Box lx={{ backgroundColor, borderRadius: "sm", overflow: "hidden" }}>
          <ListItem lx={{ backgroundColor }}>
            <ListItemLeading>
              <ListItemContent>
                <ListItemTitle>{row.name}</ListItemTitle>
              </ListItemContent>
            </ListItemLeading>
            {showHandle ? (
              <ListItemTrailing>
                {isReordering ? (
                  // Matches the handle's padding so the icon doesn't shift on swap.
                  <Box lx={{ padding: "s8" }}>
                    <Spinner size={24} testID={`card-asset-reorder-spinner-${row.id}`} />
                  </Box>
                ) : (
                  <SortableListHandle>
                    <View
                      accessible
                      accessibilityRole="button"
                      accessibilityLabel={reorderLabel}
                      accessibilityActions={[
                        { name: "decrement", label: t("payTab.card.assets.manageDialog.moveUp") },
                        {
                          name: "increment",
                          label: t("payTab.card.assets.manageDialog.moveDown"),
                        },
                      ]}
                      onAccessibilityAction={event => {
                        if (event.nativeEvent.actionName === "decrement") onMoveUp();
                        if (event.nativeEvent.actionName === "increment") onMoveDown();
                      }}
                      testID={`card-asset-reorder-handle-${row.id}`}
                    >
                      {/* Bigger touch target for the long-press-to-drag gesture. */}
                      <Box lx={{ padding: "s8" }}>
                        <MenuBurger size={24} />
                      </Box>
                    </View>
                  </SortableListHandle>
                )}
              </ListItemTrailing>
            ) : null}
          </ListItem>
        </Box>
      </SortableListItemShadow>
    </Box>
  );
}

export type CardAssetsManageDrawerProps = Pick<
  CardAssetsViewModel,
  "rows" | "onMoveAsset" | "reorderingAssetIds"
> &
  Readonly<{
    onAddAsset?: () => void;
  }>;

export function CardAssetsManageDrawer({
  rows,
  onAddAsset,
  onMoveAsset,
  reorderingAssetIds,
}: CardAssetsManageDrawerProps) {
  const { t } = useTranslation();

  const moveByOffset = useCallback(
    (id: string, offset: number) => {
      const fromIndex = rows.findIndex(row => row.id === id);
      const toIndex = Math.max(0, Math.min(rows.length - 1, fromIndex + offset));
      if (fromIndex >= 0 && fromIndex !== toIndex) void onMoveAsset(id, toIndex);
    },
    [rows, onMoveAsset],
  );

  const renderItem = useCallback(
    ({ item, isActive, isMovePending }: SortableListRenderItemInfo<CardAssetRow>) => (
      <AssetRow
        row={item}
        showHandle={rows.length > 1}
        isDragging={isActive}
        isReordering={isMovePending || reorderingAssetIds.has(item.id)}
        reorderLabel={t("payTab.card.assets.manageDialog.reorder", { asset: item.name })}
        onMoveUp={() => moveByOffset(item.id, -1)}
        onMoveDown={() => moveByOffset(item.id, 1)}
      />
    ),
    [rows.length, reorderingAssetIds, t, moveByOffset],
  );

  const keyExtractor = useCallback((row: CardAssetRow) => row.id, []);

  const handleReorder = useCallback(
    ({ key, toIndex }: SortableListMove) => onMoveAsset(key, toIndex),
    [onMoveAsset],
  );

  return (
    <Box lx={{ gap: "s24", paddingBottom: "s24" }}>
      <Box lx={{ gap: "s8" }}>
        <Text typography="heading3SemiBold" lx={{ color: "base" }}>
          {t("payTab.card.assets.manageDialog.title")}
        </Text>
        <Text typography="body2" lx={{ color: "muted" }}>
          {t("payTab.card.assets.manageDialog.description")}
        </Text>
      </Box>
      <Box lx={{ backgroundColor: "surface", borderRadius: "md" }}>
        <SortableList
          data={rows}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          onReorder={handleReorder}
        />
      </Box>
      <CardAssetsManageFooter onAddAsset={onAddAsset} />
    </Box>
  );
}
