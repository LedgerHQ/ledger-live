import { ScrollView } from "react-native";
import {
  Box,
  SegmentedControl,
  SegmentedControlButton,
  Subheader,
  SubheaderRow,
  SubheaderTitle,
} from "@ledgerhq/lumen-ui-rnative";
import type { Option } from "../../crypto-assets-list/constants";

export function Choice({
  label,
  options,
  value,
  onChange,
}: Readonly<{
  label: string;
  options: readonly Option[];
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
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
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
      </ScrollView>
    </Box>
  );
}
