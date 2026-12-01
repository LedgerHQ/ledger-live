import { Box, Switch, Tag, Text } from "@ledgerhq/lumen-ui-rnative";
import type { WalletFeaturesParamRow } from "../../types";
import { copy } from "../../wallet-features/copy";
import { ROW_LX } from "../../styles";
import { Section } from "../Section/Section";

const LABEL_LX = { flexDirection: "row", alignItems: "center", gap: "s8", flexShrink: 1 } as const;

export function ParamsSection({
  rows,
  onChange,
}: Readonly<{
  rows: readonly WalletFeaturesParamRow[];
  onChange: (key: string, enabled: boolean) => void;
}>) {
  return (
    <Section title={copy.paramsTitle} description={copy.paramsDescription}>
      {rows.map(row => (
        <Box key={row.key} lx={ROW_LX}>
          <Box lx={LABEL_LX}>
            <Text typography="body2" lx={{ color: "base" }} style={{ flexShrink: 1 }}>
              {row.label}
            </Text>
            {row.isOn && <Tag appearance="success" size="sm" label={copy.paramOn} />}
          </Box>
          <Switch
            accessibilityLabel={row.label}
            checked={row.isOn}
            disabled={row.isLocked}
            onCheckedChange={enabled => onChange(row.key, enabled)}
          />
        </Box>
      ))}
    </Section>
  );
}
