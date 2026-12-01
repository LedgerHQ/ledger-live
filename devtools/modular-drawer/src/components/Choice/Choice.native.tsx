import {
  Box,
  SegmentedControl,
  SegmentedControlButton,
  Subheader,
  SubheaderRow,
  SubheaderTitle,
} from "@ledgerhq/lumen-ui-rnative";
import type { ModularDrawerOption } from "../../types";

export function Choice({
  label,
  options,
  value,
  onChange,
}: Readonly<{
  label: string;
  options: readonly ModularDrawerOption[];
  value: string;
  onChange: (value: string) => void;
}>) {
  return (
    <Box lx={{ gap: "s8" }}>
      <Subheader>
        <SubheaderRow>
          <SubheaderTitle>{label}</SubheaderTitle>
        </SubheaderRow>
      </Subheader>
      <SegmentedControl
        selectedValue={value}
        onSelectedChange={onChange}
        tabLayout="fit"
        accessibilityLabel={label}
      >
        {options.map(option => (
          <SegmentedControlButton key={option.value} value={option.value}>
            {option.label}
          </SegmentedControlButton>
        ))}
      </SegmentedControl>
    </Box>
  );
}
