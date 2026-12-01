import { Box, Switch, Text } from "@ledgerhq/lumen-ui-rnative";
import { ROW_LX } from "../../styles";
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
      <Box lx={ROW_LX}>
        <Text typography="body2" lx={{ color: "base" }} style={{ flexShrink: 1 }}>
          {label}
        </Text>
        <Switch
          accessibilityLabel={label}
          checked={checked}
          disabled={disabled}
          onCheckedChange={onChange}
        />
      </Box>
    </Section>
  );
}
