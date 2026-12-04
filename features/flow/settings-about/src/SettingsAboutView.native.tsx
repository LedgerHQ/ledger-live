import React from "react";
import { Box, Subheader, SubheaderRow, SubheaderTitle } from "@ledgerhq/lumen-ui-rnative";
import {
  Github,
  Instagram,
  Mobile,
  Note,
  QrCodeScanner,
  StarFill,
  Twitter,
} from "@ledgerhq/lumen-ui-rnative/symbols";
import { SettingsRow } from "@features/flow-settings";
import type { SettingsRowProps } from "@features/flow-settings";
import type {
  SettingsAboutRowId,
  SettingsAboutSectionId,
  SettingsAboutViewProps,
} from "./SettingsAbout.types";

const ROW_ICONS = {
  version: Mobile,
  terms: Note,
  feedback: QrCodeScanner,
  rate: StarFill,
  x: Twitter,
  instagram: Instagram,
  github: Github,
} as const satisfies Record<SettingsAboutRowId, unknown>;

/**
 * Lumen rows are 40pt (compact) or 64pt (expanded); the Figma social rows are 48pt, 8pt apart.
 * Compact rows 16pt apart, 16pt under the subheader, land each title where the design puts it.
 */
const SECTION_LAYOUT = {
  legal: { density: "expanded", gap: "s8", rowGap: "s4" },
  social: { density: "compact", gap: "s16", rowGap: "s16" },
} as const satisfies Record<
  SettingsAboutSectionId,
  { density: SettingsRowProps["density"]; gap: string; rowGap: string }
>;

export function SettingsAboutView({ sections, testID }: SettingsAboutViewProps) {
  return (
    <Box lx={{ gap: "s24" }} testID={testID}>
      {sections.map(section => {
        const layout = SECTION_LAYOUT[section.id];
        return (
          <Box key={section.id} lx={{ gap: layout.gap }}>
            {section.title ? (
              <Box lx={{ paddingHorizontal: "s8" }}>
                <Subheader>
                  <SubheaderRow>
                    <SubheaderTitle>{section.title}</SubheaderTitle>
                  </SubheaderRow>
                </Subheader>
              </Box>
            ) : null}
            <Box lx={{ gap: layout.rowGap }} testID={testID && `${testID}-${section.id}`}>
              {section.rows.map(({ id, ...row }) => {
                const Icon = ROW_ICONS[id];
                return (
                  <SettingsRow
                    key={id}
                    icon={<Icon size={24} />}
                    density={layout.density}
                    {...row}
                  />
                );
              })}
            </Box>
          </Box>
        );
      })}
    </Box>
  );
}
