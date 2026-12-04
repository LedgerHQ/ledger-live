import { Box, Switch, Text } from "@ledgerhq/lumen-ui-rnative";
import type { ModularDrawerFlagProps } from "../../types";
import { copy } from "../../modular-drawer/copy";
import { Section } from "../Section/Section";

const ROW_LX = {
  flexDirection: "row",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "s12",
} as const;

export function FlagSection({ flag }: Readonly<{ flag: ModularDrawerFlagProps }>) {
  return (
    <Section title={copy.flagTitle} description={copy.flagDescription}>
      <Box lx={ROW_LX}>
        <Text typography="body2" lx={{ color: "base" }} style={{ flexShrink: 1 }}>
          {flag.label}
        </Text>
        <Switch
          accessibilityLabel={copy.flagEnabled}
          checked={flag.enabled}
          onCheckedChange={flag.setEnabled}
        />
      </Box>
    </Section>
  );
}
