import React from "react";
import { Box, Link } from "@ledgerhq/lumen-ui-rnative";
import type { SettingsRowLink as SettingsRowLinkValue } from "../../SettingsRow.types";

type SettingsRowLinkProps = Readonly<{
  link: SettingsRowLinkValue;
  disabled: boolean;
  alignedWithIcon: boolean;
}>;

/** The link under a row, laid out like the list item leading so it lines up with the title. */
export function SettingsRowLink({ link, disabled, alignedWithIcon }: SettingsRowLinkProps) {
  return (
    <Box lx={{ flexDirection: "row", paddingHorizontal: "s8", gap: "s12" }}>
      {alignedWithIcon ? <Box lx={{ width: "s24" }} /> : null}
      <Link
        size="sm"
        underline
        onPress={disabled ? undefined : link.onSelect}
        accessibilityState={{ disabled }}
      >
        {link.label}
      </Link>
    </Box>
  );
}
