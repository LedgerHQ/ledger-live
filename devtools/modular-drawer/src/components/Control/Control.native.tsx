import {
  Box,
  Subheader,
  SubheaderDescription,
  SubheaderRow,
  SubheaderTitle,
  Switch,
} from "@ledgerhq/lumen-ui-rnative";
import type { ModularDrawerControl } from "../../types";
import { Choice } from "../Choice/Choice";

const ROW_LX = {
  flexDirection: "row",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "s12",
} as const;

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
    <Box lx={ROW_LX}>
      <Subheader style={{ flexShrink: 1 }}>
        <SubheaderRow>
          <SubheaderTitle>{control.label}</SubheaderTitle>
        </SubheaderRow>
        {control.description && <SubheaderDescription>{control.description}</SubheaderDescription>}
      </Subheader>
      <Switch
        accessibilityLabel={control.label}
        checked={control.value}
        onCheckedChange={control.onChange}
      />
    </Box>
  );
}
