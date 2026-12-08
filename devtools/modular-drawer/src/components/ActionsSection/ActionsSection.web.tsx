import { Button } from "@ledgerhq/lumen-ui-react";
import { copy } from "../../modular-drawer/copy";
import type { ActionButton } from "../../modular-drawer/useModularDrawerViewModel";
import { Section } from "../Section/Section";

export function ActionsSection({ buttons }: Readonly<{ buttons: readonly ActionButton[] }>) {
  return (
    <Section title={copy.actionsTitle} description={copy.actionsDescription}>
      <div className="flex flex-wrap gap-8">
        {buttons.map(button => (
          <Button key={button.id} appearance={button.appearance} size="sm" onClick={button.press}>
            {button.label}
          </Button>
        ))}
      </div>
    </Section>
  );
}
