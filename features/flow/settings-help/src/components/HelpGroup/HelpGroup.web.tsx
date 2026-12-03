import React from "react";
import { Subheader, SubheaderRow, SubheaderTitle } from "@ledgerhq/lumen-ui-react";
import { SettingsSection } from "@features/flow-settings";
import { HelpRow } from "../HelpRow/HelpRow";
import type { HelpGroupProps } from "./HelpGroup.types";

export function HelpGroup({ group, slots }: HelpGroupProps) {
  return (
    <section className="flex flex-col gap-8" data-testid={`settings-help-group-${group.id}`}>
      <Subheader>
        <SubheaderRow>
          <SubheaderTitle as="h2">{group.title}</SubheaderTitle>
        </SubheaderRow>
      </Subheader>
      <SettingsSection>
        {group.rows.map(row => (
          <HelpRow key={row.id} row={row} slots={slots} />
        ))}
      </SettingsSection>
    </section>
  );
}
