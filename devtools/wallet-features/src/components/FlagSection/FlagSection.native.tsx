import { Box, Switch, Text } from "@ledgerhq/lumen-ui-rnative";
import type { WalletFeaturesFlagProps } from "../../types";
import { copy } from "../../wallet-features/copy";
import { ROW_LX } from "../../styles";
import { Section } from "../Section/Section";

export function FlagSection({ flag }: Readonly<{ flag: WalletFeaturesFlagProps }>) {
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
