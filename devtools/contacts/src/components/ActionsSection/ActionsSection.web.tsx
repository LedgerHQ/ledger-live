import { Button } from "@ledgerhq/lumen-ui-react";
import type { ContactsToolActions } from "../../types";
import { copy } from "../../contacts/copy";
import { Section } from "../Section/Section";

export function ActionsSection({ actions }: Readonly<{ actions: ContactsToolActions }>) {
  return (
    <Section title={copy.actionsTitle} description={copy.actionsDescription}>
      <div className="flex flex-wrap gap-8">
        <Button appearance="accent" size="sm" onClick={actions.loadSamples}>
          {copy.loadSamples}
        </Button>
        <Button appearance="accent" size="sm" onClick={actions.loadFromSendHistory}>
          {copy.loadFromSendHistory}
        </Button>
        <Button appearance="gray" size="sm" onClick={actions.clearContacts}>
          {copy.clearContacts}
        </Button>
        <Button appearance="gray" size="sm" onClick={actions.restoreDefaults}>
          {copy.restoreDefaults}
        </Button>
      </div>
    </Section>
  );
}
