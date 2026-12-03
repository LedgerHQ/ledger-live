import { Box, Button } from "@ledgerhq/lumen-ui-rnative";
import type { ContactsToolActions } from "../../types";
import { copy } from "../../contacts/copy";
import { Section } from "../Section/Section";

const WRAP_LX = { flexDirection: "row", flexWrap: "wrap", gap: "s8" } as const;

export function ActionsSection({ actions }: Readonly<{ actions: ContactsToolActions }>) {
  return (
    <Section title={copy.actionsTitle} description={copy.actionsDescription}>
      <Box lx={WRAP_LX}>
        <Button appearance="accent" size="sm" onPress={actions.loadSamples}>
          {copy.loadSamples}
        </Button>
        <Button appearance="accent" size="sm" onPress={actions.loadFromSendHistory}>
          {copy.loadFromSendHistory}
        </Button>
        <Button appearance="gray" size="sm" onPress={actions.clearContacts}>
          {copy.clearContacts}
        </Button>
        <Button appearance="gray" size="sm" onPress={actions.restoreDefaults}>
          {copy.restoreDefaults}
        </Button>
      </Box>
    </Section>
  );
}
