import { Subheader, SubheaderRow, SubheaderTitle, Switch } from "@ledgerhq/lumen-ui-react";
import type { ContactsToolFlag } from "../../types";
import { copy } from "../../contacts/copy";
import { Section } from "../Section/Section";

export function FlagSection({ flag }: Readonly<{ flag: ContactsToolFlag }>) {
  return (
    <Section title={copy.flagTitle} description={copy.flagDescription}>
      <div className="flex items-center justify-between gap-12">
        <Subheader>
          <SubheaderRow>
            <SubheaderTitle as="span">{flag.label}</SubheaderTitle>
          </SubheaderRow>
        </Subheader>
        <Switch aria-label={copy.flagEnabled} selected={flag.enabled} onChange={flag.setEnabled} />
      </div>
    </Section>
  );
}
