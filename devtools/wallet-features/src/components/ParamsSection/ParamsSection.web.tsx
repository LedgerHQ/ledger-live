import { Subheader, SubheaderRow, SubheaderTitle, Switch, Tag } from "@ledgerhq/lumen-ui-react";
import type { WalletFeaturesParamRow } from "../../types";
import { copy } from "../../wallet-features/copy";
import { Section } from "../Section/Section";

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
        <div key={row.key} className="flex items-center justify-between gap-12">
          <div className="flex items-center gap-8">
            <Subheader>
              <SubheaderRow>
                <SubheaderTitle as="span">{row.label}</SubheaderTitle>
              </SubheaderRow>
            </Subheader>
            {row.isOn && <Tag appearance="success" size="sm" label={copy.paramOn} />}
          </div>
          <Switch
            aria-label={row.label}
            selected={row.isOn}
            disabled={row.isLocked}
            onChange={enabled => onChange(row.key, enabled)}
          />
        </div>
      ))}
    </Section>
  );
}
