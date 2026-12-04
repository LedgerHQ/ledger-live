import type { ModularDrawerElements, ModularDrawerOption } from "../types";

export const NO_ELEMENT = "undefined";

export interface ElementGroup {
  readonly key: keyof ModularDrawerElements;
  readonly title: string;
  readonly values: readonly string[];
}

export const toLabel = (value: string): string =>
  value === NO_ELEMENT
    ? "Undefined"
    : value.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, first => first.toUpperCase());

/** The values the wallet API's drawer configuration accepts for each element. */
export const ELEMENT_GROUPS: readonly ElementGroup[] = [
  { key: "assetsLeft", title: "Assets: left element", values: [NO_ELEMENT, "apy", "marketTrend"] },
  {
    key: "assetsRight",
    title: "Assets: right element",
    values: [NO_ELEMENT, "balance", "marketTrend"],
  },
  {
    key: "networksLeft",
    title: "Networks: left element",
    values: [NO_ELEMENT, "numberOfAccounts", "numberOfAccountsAndApy"],
  },
  { key: "networksRight", title: "Networks: right element", values: [NO_ELEMENT, "balance"] },
];

export const toOptions = (values: readonly string[]): readonly ModularDrawerOption[] =>
  values.map(value => ({ value, label: toLabel(value) }));

export const DEFAULT_ELEMENTS: ModularDrawerElements = {
  assetsLeft: NO_ELEMENT,
  assetsRight: NO_ELEMENT,
  networksLeft: NO_ELEMENT,
  networksRight: NO_ELEMENT,
};
