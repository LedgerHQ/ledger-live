import {
  SegmentedControl,
  SegmentedControlButton,
  Subheader,
  SubheaderRow,
  SubheaderTitle,
} from "@ledgerhq/lumen-ui-react";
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
    <div className="flex flex-col gap-8">
      <Subheader>
        <SubheaderRow>
          <SubheaderTitle as="span">{label}</SubheaderTitle>
        </SubheaderRow>
      </Subheader>
      <SegmentedControl
        className="self-start"
        selectedValue={value}
        onSelectedChange={onChange}
        tabLayout="fit"
        aria-label={label}
      >
        {options.map(option => (
          <SegmentedControlButton key={option.value} value={option.value}>
            {option.label}
          </SegmentedControlButton>
        ))}
      </SegmentedControl>
    </div>
  );
}
