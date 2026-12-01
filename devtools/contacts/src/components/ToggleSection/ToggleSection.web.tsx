import { Subheader, SubheaderRow, SubheaderTitle, Switch } from "@ledgerhq/lumen-ui-react";
import { Section } from "../Section/Section";

export function ToggleSection({
  title,
  description,
  label,
  checked,
  disabled = false,
  onChange,
}: Readonly<{
  title: string;
  description: string;
  label: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}>) {
  return (
    <Section title={title} description={description}>
      <div className="flex items-center justify-between gap-12">
        <Subheader>
          <SubheaderRow>
            <SubheaderTitle as="span">{label}</SubheaderTitle>
          </SubheaderRow>
        </Subheader>
        <Switch aria-label={label} selected={checked} disabled={disabled} onChange={onChange} />
      </div>
    </Section>
  );
}
