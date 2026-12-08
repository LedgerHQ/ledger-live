import {
  DEBUG_ENTRIES,
  SETTINGS_DEBUG_ROWS,
  type DebugEntryNode,
  type DebugSectionId,
} from "../model/debugCatalog";
import type { DebugPlatform, SettingsDebugRowId } from "../model/debugVocabulary";
import { isAvailableOn } from "./debugCatalogQueries";

export type DebugSearchHit =
  | Readonly<{ kind: "entry"; entry: DebugEntryNode }>
  | Readonly<{ kind: "settingsRow"; row: SettingsDebugRowId; section: DebugSectionId }>;

export type DebugSearchTexts = Readonly<{
  entryTitle: (entry: DebugEntryNode) => string;
  settingsRows: readonly Readonly<{ id: SettingsDebugRowId; title: string }>[];
}>;

function isSubsequence(word: string, candidate: string): boolean {
  let next = 0;
  for (const letter of candidate) {
    if (letter === word[next]) next++;
  }
  return next >= word.length;
}

function isFuzzyMatch(word: string, candidate: string): boolean {
  if (word.length < 3 || word[0] !== candidate[0]) return false;
  if (isSubsequence(word, candidate)) return true;
  for (let i = 1; i < word.length - 1; i++) {
    const swapped = word.slice(0, i) + word[i + 1] + word[i] + word.slice(i + 2);
    if (isSubsequence(swapped, candidate)) return true;
  }
  return false;
}

function wordScore(word: string, titleWords: readonly string[]): number {
  if (titleWords.includes(word)) return 4;
  if (titleWords.some(candidate => candidate.startsWith(word))) return 3;
  if (titleWords.join("").includes(word)) return 2;
  return titleWords.some(candidate => isFuzzyMatch(word, candidate)) ? 1 : 0;
}

function toWords(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
}

export function searchDebug(
  query: string,
  platform: DebugPlatform,
  texts: DebugSearchTexts,
): readonly DebugSearchHit[] {
  const queryWords = toWords(query);
  if (queryWords.length === 0) return [];
  const hits: { score: number; length: number; hit: DebugSearchHit }[] = [];
  function add(hit: DebugSearchHit, title: string) {
    const titleWords = toWords(title);
    let score = 0;
    for (const word of queryWords) {
      const points = wordScore(word, titleWords);
      if (!points) return;
      score += points;
    }
    hits.push({ score, length: title.length, hit });
  }
  for (const entry of DEBUG_ENTRIES) {
    if (isAvailableOn(entry, platform)) add({ kind: "entry", entry }, texts.entryTitle(entry));
  }
  for (const { id, title } of texts.settingsRows) {
    const { section, platforms } = SETTINGS_DEBUG_ROWS[id];
    const supported: readonly DebugPlatform[] = platforms;
    if (supported.includes(platform)) add({ kind: "settingsRow", row: id, section }, title);
  }
  hits.sort((a, b) => b.score - a.score || a.length - b.length);
  return hits.map(({ hit }) => hit);
}
