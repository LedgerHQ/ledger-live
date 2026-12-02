import { LEGACY_MENU_ENTRIES } from "../model/debugCatalog";

type SortableRow = Readonly<{ id: string; title: string }>;

export function sortMenuRows<Row extends SortableRow>(
  rows: readonly Row[],
  language: string,
): Row[] {
  const { compare: compareTitles } = new Intl.Collator(language, {
    sensitivity: "base",
    numeric: true,
  });
  const isLegacyMenu = (row: Row) => Number(LEGACY_MENU_ENTRIES.has(row.id));
  return [...rows].sort(
    (a, b) => isLegacyMenu(a) - isLegacyMenu(b) || compareTitles(a.title, b.title),
  );
}
