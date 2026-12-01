import { Box, Button } from "@ledgerhq/lumen-ui-rnative";
import { copy } from "../../modular-drawer/copy";
import type { ActionButton } from "../../modular-drawer/useModularDrawerViewModel";
import { Section } from "../Section/Section";

const WRAP_LX = { flexDirection: "row", flexWrap: "wrap", gap: "s8" } as const;

export function ActionsSection({ buttons }: Readonly<{ buttons: readonly ActionButton[] }>) {
  return (
    <Section title={copy.actionsTitle} description={copy.actionsDescription}>
      <Box lx={WRAP_LX}>
        {buttons.map(button => (
          <Button key={button.id} appearance={button.appearance} size="sm" onPress={button.press}>
            {button.label}
          </Button>
        ))}
      </Box>
    </Section>
  );
}
