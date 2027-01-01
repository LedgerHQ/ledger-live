const MAX_SUGGESTIONS = 5;
const MIN_WORD_SIMILARITY = 0.6;

const toWords = (text: string) =>
  text
    .split(/[^a-zA-Z0-9]+|(?<=[a-z0-9])(?=[A-Z])/)
    .filter(Boolean)
    .map(word => word.toLowerCase());

const toBigrams = (word: string) =>
  new Set(Array.from({ length: word.length - 1 }, (_, index) => word.slice(index, index + 2)));

/** Dice coefficient on letter pairs: 1 for the same word, high for a typo. */
function wordSimilarity(left: string, right: string): number {
  if (left === right) return 1;
  const leftBigrams = toBigrams(left);
  const rightBigrams = toBigrams(right);
  const total = leftBigrams.size + rightBigrams.size;
  const shared = [...leftBigrams].filter(bigram => rightBigrams.has(bigram)).length;
  return total === 0 ? 0 : (2 * shared) / total;
}

function scoreFlag(queryWords: readonly string[], id: string): number {
  const flagWords = toWords(id);
  return queryWords.reduce((score, queryWord) => {
    const best = Math.max(...flagWords.map(flagWord => wordSimilarity(queryWord, flagWord)));
    return best >= MIN_WORD_SIMILARITY ? score + best : score;
  }, 0);
}

/** Returns the ids that share the most words with the query, best first. */
export function suggestFlags(query: string, ids: readonly string[]): string[] {
  const queryWords = toWords(query);
  return ids
    .map(id => ({ id, score: scoreFlag(queryWords, id) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || a.id.length - b.id.length)
    .slice(0, MAX_SUGGESTIONS)
    .map(({ id }) => id);
}
