import type { SystemParts } from "../redaction/types";

export function buildCopyText(system: SystemParts, prompt: string): string {
  const [instructions, appReference] = system;
  const reference = appReference === undefined ? "" : `${appReference}\n\n`;
  return `<instructions>\n${instructions}\n</instructions>\n\n${reference}${prompt}`;
}
