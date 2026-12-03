import type { DebugEntryNode, DebugSectionId, DebugSectionNode } from "../model/debugCatalog";
import type { DebugPlatform, SettingsDebugRowId } from "../model/debugVocabulary";
import {
  getEntriesOfSection,
  getVisibleSections,
  isSettingsRowOfSection,
} from "./debugCatalogQueries";

export type DebugSearchHit =
  | Readonly<{ kind: "section"; section: DebugSectionNode }>
  | Readonly<{ kind: "entry"; entry: DebugEntryNode }>
  | Readonly<{ kind: "settingsRow"; row: SettingsDebugRowId; section: DebugSectionId }>;

export type DebugSearchTexts = Readonly<{
  sectionTitle: (section: DebugSectionId) => string;
  entryTitle: (entry: DebugEntryNode) => string;
  settingsRows: readonly Readonly<{ id: SettingsDebugRowId; title: string }>[];
}>;

function matchesEveryToken(tokens: readonly string[], ...texts: readonly string[]): boolean {
  const haystack = texts.join(" ").toLowerCase();
  return tokens.every(token => haystack.includes(token));
}

function isRedirectTarget(section: DebugSectionNode, entry: DebugEntryNode): boolean {
  return section.destination.kind === "redirect" && section.destination.to === entry.id;
}

export function searchDebug(
  query: string,
  platform: DebugPlatform,
  texts: DebugSearchTexts,
): readonly DebugSearchHit[] {
  const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [];

  return getVisibleSections(platform).flatMap(section => {
    const sectionTitle = texts.sectionTitle(section.id);
    const sectionHit: readonly DebugSearchHit[] = matchesEveryToken(tokens, sectionTitle)
      ? [{ kind: "section", section }]
      : [];
    const entryHits: readonly DebugSearchHit[] = getEntriesOfSection(section.id, platform)
      .filter(entry => !isRedirectTarget(section, entry))
      .filter(entry =>
        matchesEveryToken(tokens, texts.entryTitle(entry), ...entry.tags, sectionTitle),
      )
      .map(entry => ({ kind: "entry", entry }));
    const settingsRowHits: readonly DebugSearchHit[] = texts.settingsRows
      .filter(({ id }) => isSettingsRowOfSection(id, section.id))
      .filter(({ title }) => matchesEveryToken(tokens, title, sectionTitle))
      .map(({ id }) => ({ kind: "settingsRow", row: id, section: section.id }));

    return [...sectionHit, ...entryHits, ...settingsRowHits];
  });
}
