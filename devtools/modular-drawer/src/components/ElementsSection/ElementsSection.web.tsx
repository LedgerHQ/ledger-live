import { copy } from "../../modular-drawer/copy";
import type { ElementPicker } from "../../modular-drawer/useModularDrawerViewModel";
import { Choice } from "../Choice/Choice";
import { Section } from "../Section/Section";

export function ElementsSection({ pickers }: Readonly<{ pickers: readonly ElementPicker[] }>) {
  return (
    <Section title={copy.elementsTitle} description={copy.elementsDescription}>
      {pickers.map(picker => (
        <Choice
          key={picker.key}
          label={picker.title}
          options={picker.options}
          value={picker.value}
          onChange={picker.select}
        />
      ))}
    </Section>
  );
}
