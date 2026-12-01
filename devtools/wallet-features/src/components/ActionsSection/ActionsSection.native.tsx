import { Box, Button } from "@ledgerhq/lumen-ui-rnative";
import type { WalletFeaturesAction } from "../../types";
import { copy } from "../../wallet-features/copy";
import { Section } from "../Section/Section";

const WRAP_LX = { flexDirection: "row", flexWrap: "wrap", gap: "s8" } as const;

export function ActionsSection({
  canEnableAll,
  canDisableAll,
  onSetAll,
  actions,
}: Readonly<{
  canEnableAll: boolean;
  canDisableAll: boolean;
  onSetAll: (enabled: boolean) => void;
  actions: readonly WalletFeaturesAction[];
}>) {
  return (
    <Section title={copy.actionsTitle} description={copy.actionsDescription}>
      <Box lx={WRAP_LX}>
        <Button
          appearance="accent"
          size="sm"
          disabled={!canEnableAll}
          onPress={() => onSetAll(true)}
        >
          {copy.enableAll}
        </Button>
        <Button
          appearance="gray"
          size="sm"
          disabled={!canDisableAll}
          onPress={() => onSetAll(false)}
        >
          {copy.disableAll}
        </Button>
        {actions.map(action => (
          <Button key={action.id} appearance="gray" size="sm" onPress={action.run}>
            {action.label}
          </Button>
        ))}
      </Box>
    </Section>
  );
}
