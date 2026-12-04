import { useMemo, useState } from "react";
import type { ModularDrawerElements, ModularDrawerOption, ModularDrawerToolProps } from "../types";
import { DEFAULT_ELEMENTS, ELEMENT_GROUPS, toOptions } from "./elements";

export interface ElementPicker {
  readonly key: keyof ModularDrawerElements;
  readonly title: string;
  readonly options: readonly ModularDrawerOption[];
  readonly value: string;
  readonly select: (value: string) => void;
}

export interface ActionButton {
  readonly id: string;
  readonly label: string;
  readonly appearance: "accent" | "gray";
  readonly press: () => void;
}

/** Local UI state of the tool: the elements picked, applied by the host's actions. */
export function useModularDrawerViewModel({
  actions,
  initialElements = DEFAULT_ELEMENTS,
}: ModularDrawerToolProps) {
  const [elements, setElements] = useState<ModularDrawerElements>(initialElements);

  const pickers = useMemo<readonly ElementPicker[]>(
    () =>
      ELEMENT_GROUPS.map(group => ({
        key: group.key,
        title: group.title,
        options: toOptions(group.values),
        value: elements[group.key],
        select: (value: string) => setElements(current => ({ ...current, [group.key]: value })),
      })),
    [elements],
  );

  const buttons = useMemo<readonly ActionButton[]>(
    () =>
      actions.map((action, index) => ({
        id: action.id,
        label: action.label,
        appearance: action.appearance ?? (index === 0 ? "accent" : "gray"),
        press: () => action.run(elements),
      })),
    [actions, elements],
  );

  return { pickers, buttons };
}
