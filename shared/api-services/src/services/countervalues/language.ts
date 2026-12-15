import { CVS_LANGUAGES } from "./constants";
import type { CvsLanguage } from "./types";

const CVS_LANGUAGE_SET: ReadonlySet<string> = new Set(CVS_LANGUAGES);

function isCvsLanguage(value: string): value is CvsLanguage {
  return CVS_LANGUAGE_SET.has(value);
}

export function toCvsLanguage(appLanguage: string): CvsLanguage {
  const normalized = appLanguage.toLowerCase();
  if (isCvsLanguage(normalized)) return normalized;

  const [base] = normalized.split("-");
  if (base === "pt") return "pt-br";
  return isCvsLanguage(base) ? base : "en";
}
