import { Button, Tag, TextInput } from "@ledgerhq/lumen-ui-react";
import type { ContactsListSectionModel } from "../../types";
import { copy } from "../../contacts/copy";
import { Section } from "../Section/Section";

export type ListSectionPreset = {
  readonly id: string;
  readonly label: string;
  readonly isSelected: boolean;
  readonly select: () => void;
};

export function ListSection({
  model,
  presets = [],
}: Readonly<{ model: ContactsListSectionModel; presets?: readonly ListSectionPreset[] }>) {
  return (
    <Section title={model.title} description={model.description}>
      {model.values.length > 0 && (
        <div className="flex flex-wrap gap-8">
          {model.values.map(value => (
            <Tag key={value} appearance="base" size="sm" label={value} />
          ))}
        </div>
      )}
      {presets.length > 0 && (
        <div className="flex flex-wrap gap-8">
          {presets.map(preset => (
            <Button
              key={preset.id}
              appearance={preset.isSelected ? "accent" : "gray"}
              size="sm"
              disabled={model.isLocked}
              onClick={preset.select}
            >
              {preset.label}
            </Button>
          ))}
        </div>
      )}
      <div className="flex items-center gap-8">
        <TextInput
          className="min-w-0 flex-1"
          aria-label={model.inputLabel}
          value={model.input}
          placeholder={model.placeholder}
          disabled={model.isLocked}
          onChange={event => model.setInput(event.target.value)}
        />
        <Button appearance="base" size="sm" disabled={!model.canApply} onClick={model.apply}>
          {copy.apply}
        </Button>
      </div>
    </Section>
  );
}
