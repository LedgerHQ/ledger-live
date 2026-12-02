import { ClaudeClientError } from "../errors";
import type { ClaudeTextRequest } from "../types";

const WHITESPACE = /\s/;

const hasText = (value: string) => value.trim().length > 0;

export function validateRequest({ apiKey, system, prompt }: ClaudeTextRequest): void {
  const keyIsUsable = apiKey.length > 0 && !WHITESPACE.test(apiKey);
  const systemIsUsable = (system.length === 1 || system.length === 2) && system.every(hasText);
  if (!keyIsUsable || !systemIsUsable || !hasText(prompt)) {
    throw new ClaudeClientError("invalid-request");
  }
}
