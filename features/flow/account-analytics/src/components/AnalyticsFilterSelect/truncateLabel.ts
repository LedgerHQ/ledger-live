const MAX_TRIGGER_LABEL_LENGTH = 16;

export function truncateLabel(label: string): string {
  const codePoints = Array.from(label);
  return codePoints.length > MAX_TRIGGER_LABEL_LENGTH
    ? `${codePoints
        .slice(0, MAX_TRIGGER_LABEL_LENGTH - 1)
        .join("")
        .trimEnd()}…`
    : label;
}
