import { Box, Button, Tag, TextInput } from "@ledgerhq/lumen-ui-rnative";
import type { ContactsListSectionModel } from "../../types";
import { copy } from "../../contacts/copy";
import { Section } from "../Section/Section";

export type ListSectionPreset = {
  readonly id: string;
  readonly label: string;
  readonly isSelected: boolean;
  readonly select: () => void;
};

const WRAP_LX = { flexDirection: "row", flexWrap: "wrap", gap: "s8" } as const;
const INPUT_ROW_LX = { flexDirection: "row", alignItems: "center", gap: "s8" } as const;

export function ListSection({
  model,
  presets = [],
}: Readonly<{ model: ContactsListSectionModel; presets?: readonly ListSectionPreset[] }>) {
  return (
    <Section title={model.title} description={model.description}>
      {model.values.length > 0 && (
        <Box lx={WRAP_LX}>
          {model.values.map(value => (
            <Tag key={value} appearance="base" size="sm" label={value} />
          ))}
        </Box>
      )}
      {presets.length > 0 && (
        <Box lx={WRAP_LX}>
          {presets.map(preset => (
            <Button
              key={preset.id}
              appearance={preset.isSelected ? "accent" : "gray"}
              size="sm"
              disabled={model.isLocked}
              onPress={preset.select}
            >
              {preset.label}
            </Button>
          ))}
        </Box>
      )}
      <Box lx={INPUT_ROW_LX}>
        <TextInput
          lx={{ flex: 1 }}
          accessibilityLabel={model.inputLabel}
          value={model.input}
          placeholder={model.placeholder}
          editable={!model.isLocked}
          autoCapitalize="none"
          autoCorrect={false}
          onChangeText={model.setInput}
        />
        <Button appearance="gray" size="sm" disabled={!model.canApply} onPress={model.apply}>
          {copy.apply}
        </Button>
      </Box>
    </Section>
  );
}
