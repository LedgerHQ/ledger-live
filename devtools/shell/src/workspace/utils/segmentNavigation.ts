const SEGMENT_SELECTOR = '[role="radio"]';

const isSegment = (element: Element | null): element is HTMLElement =>
  element instanceof HTMLElement && element.matches(SEGMENT_SELECTOR);

const segmentsOf = (segment: Element): HTMLElement[] =>
  Array.from(segment.parentElement?.children ?? []).filter(isSegment);

/** The segment that takes the focus when `segment` closes: the next one, else the previous one. */
export function segmentAfterClose(segment: Element): HTMLElement | undefined {
  return [segment.nextElementSibling, segment.previousElementSibling].find(isSegment);
}

const KEY_STEPS: Readonly<Record<string, number>> = {
  ArrowRight: 1,
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowUp: -1,
};

/** The segment an arrow, Home or End key goes to, as in a radio group: the arrows wrap around. */
export function segmentForKey(segment: Element, key: string): HTMLElement | undefined {
  const segments = segmentsOf(segment);
  if (key === "Home") return segments.at(0);
  if (key === "End") return segments.at(-1);
  const step = KEY_STEPS[key];
  if (step === undefined) return undefined;
  const index = segments.findIndex(candidate => candidate === segment);
  return segments.at((index + step) % segments.length);
}
