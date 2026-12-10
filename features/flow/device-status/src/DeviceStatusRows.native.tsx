import React from "react";
import {
  Box,
  ListItem,
  ListItemContent,
  ListItemDescription,
  ListItemLeading,
  ListItemTitle,
  ListItemTrailing,
  Spot,
  Tag,
} from "@ledgerhq/lumen-ui-rnative";
import { Check } from "@ledgerhq/lumen-ui-rnative/symbols";
import type { DeviceVerdict } from "@features/platform-device-kit";
import { useTranslation } from "@shared/i18n";
import type { DeviceStatusRow } from "./DeviceStatus.types";
import { GLYPHS, toneOf } from "./deviceStatusVisuals";

const ROW_TAG_APPEARANCE = {
  connected: "success",
  available: "accent-subtle",
  unavailable: "gray",
} as const;

/** One list (PRD D21): the active device has a check, every other device its status tag. */
export function DeviceStatusRows({
  rows,
  verdict,
  onSelectRow,
}: Readonly<{
  rows: ReadonlyArray<DeviceStatusRow>;
  verdict: DeviceVerdict;
  onSelectRow: (key: string) => void;
}>) {
  const { t } = useTranslation();
  return (
    <Box lx={{ marginHorizontal: "-s8", marginTop: "s24" }}>
      {rows.map(row => {
        const isActiveAndConnected = row.isActive && row.status === "connected";
        return (
          <ListItem
            key={row.key}
            onPress={() => {
              if (!isActiveAndConnected) onSelectRow(row.key);
            }}
            testID={`device-status-${row.status}-${row.key}`}
          >
            <ListItemLeading>
              <Spot size={48} icon={GLYPHS[row.glyph]} />
              <ListItemContent>
                <ListItemTitle typography="body2SemiBold">{row.name}</ListItemTitle>
                {row.isActive && !isActiveAndConnected ? (
                  <ListItemDescription lx={{ color: toneOf(verdict) }}>
                    {t(`deviceStatus.verdict.${verdict}`)}
                  </ListItemDescription>
                ) : null}
              </ListItemContent>
            </ListItemLeading>
            <ListItemTrailing>
              {row.isActive ? (
                <Check size={24} color="active" />
              ) : (
                <Tag
                  size="md"
                  appearance={ROW_TAG_APPEARANCE[row.status]}
                  label={t(`deviceStatus.rowStatus.${row.status}`)}
                />
              )}
            </ListItemTrailing>
          </ListItem>
        );
      })}
    </Box>
  );
}
