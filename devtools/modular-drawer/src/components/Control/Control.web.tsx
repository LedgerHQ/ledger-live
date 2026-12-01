import {
  Subheader,
  SubheaderDescription,
  SubheaderRow,
  SubheaderTitle,
  Switch,
} from "@ledgerhq/lumen-ui-react";
import type { ModularDrawerControl } from "../../types";
import { Choice } from "../Choice/Choice";

export function Control({ control }: Readonly<{ control: ModularDrawerControl }>) {
  if (control.kind === "choice") {
    return (
      <Choice
        label={control.label}
        options={control.options}
        value={control.value}
        onChange={control.onChange}
      />
    );
  }
  return (
    <div className="flex items-center justify-between gap-12">
      <Subheader>
        <SubheaderRow>
          <SubheaderTitle as="span">{control.label}</SubheaderTitle>
        </SubheaderRow>
        {control.description && <SubheaderDescription>{control.description}</SubheaderDescription>}
      </Subheader>
      <Switch aria-label={control.label} selected={control.value} onChange={control.onChange} />
    </div>
  );
}
