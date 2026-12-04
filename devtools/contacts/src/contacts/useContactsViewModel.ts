import { useCallback, useMemo, useState } from "react";
import type { ContactsListSectionModel, ContactsToolProps } from "../types";
import { copy } from "./copy";

const toInput = (values: readonly string[]) => values.join(", ");

export const areFamiliesEqual = (left: readonly string[], right: readonly string[]) => {
  if (left.length !== right.length) return false;
  const leftFamilies = new Set(left);
  return right.every(family => leftFamilies.has(family));
};

function useListSection(
  base: Pick<ContactsListSectionModel, "title" | "description" | "inputLabel" | "placeholder">,
  values: readonly string[],
  isLocked: boolean,
  applyInput: (input: string) => void,
  requiresInput: boolean,
): ContactsListSectionModel {
  const [draft, setDraft] = useState<string | null>(null);
  const input = draft ?? toInput(values);

  const apply = useCallback(() => {
    applyInput(input);
    setDraft(null);
  }, [applyInput, input]);

  return {
    ...base,
    values,
    input,
    setInput: setDraft,
    apply,
    canApply: !isLocked && (!requiresInput || input.trim().length > 0),
    isLocked,
  };
}

export function useContactsViewModel({ flag, families, excludedCurrencyIds }: ContactsToolProps) {
  const [isJsonShown, setIsJsonShown] = useState(false);
  const toggleJson = useCallback(() => setIsJsonShown(shown => !shown), []);
  const json = useMemo(() => JSON.stringify(flag.value, null, 2), [flag.value]);
  const isLocked = !flag.enabled;

  const familiesSection = useListSection(
    {
      title: copy.familiesTitle,
      description: copy.familiesDescription,
      inputLabel: copy.familiesInputLabel,
      placeholder: copy.familiesPlaceholder,
    },
    families.value,
    isLocked,
    families.applyInput,
    true,
  );
  const excludedSection = useListSection(
    {
      title: copy.excludedTitle,
      description: copy.excludedDescription,
      inputLabel: copy.excludedInputLabel,
      placeholder: copy.excludedPlaceholder,
    },
    excludedCurrencyIds.value,
    isLocked,
    excludedCurrencyIds.applyInput,
    false,
  );

  const presets = useMemo(
    () =>
      families.presets.map(preset => ({
        id: preset.id,
        label: preset.label,
        isSelected: areFamiliesEqual(families.value, preset.families),
        select: () => families.setValue(preset.families),
      })),
    [families],
  );

  return { isLocked, familiesSection, excludedSection, presets, isJsonShown, toggleJson, json };
}
