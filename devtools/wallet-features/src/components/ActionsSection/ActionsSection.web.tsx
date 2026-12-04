import { Button } from "@ledgerhq/lumen-ui-react";
import type { WalletFeaturesAction } from "../../types";
import { copy } from "../../wallet-features/copy";
import { Section } from "../Section/Section";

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
      <div className="flex flex-wrap gap-8">
        <Button
          appearance="accent"
          size="sm"
          disabled={!canEnableAll}
          onClick={() => onSetAll(true)}
        >
          {copy.enableAll}
        </Button>
        <Button
          appearance="gray"
          size="sm"
          disabled={!canDisableAll}
          onClick={() => onSetAll(false)}
        >
          {copy.disableAll}
        </Button>
        {actions.map(action => (
          <Button key={action.id} appearance="gray" size="sm" onClick={action.run}>
            {action.label}
          </Button>
        ))}
      </div>
    </Section>
  );
}
