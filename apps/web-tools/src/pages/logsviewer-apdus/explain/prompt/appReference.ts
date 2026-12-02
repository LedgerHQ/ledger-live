import type { ApduRegistry } from "../../types";
import { appStatusTables, statusReferenceLines } from "../redaction/statusLabels";
import { isPromptSafeLiteral } from "../redaction/validators";
import { commandReferenceLines } from "./systemPrompt";

function appLines(registry: ApduRegistry, app: string): string[] {
  const table = Object.prototype.hasOwnProperty.call(registry.apps, app) ? registry.apps[app] : {};
  return [
    `App ${app}`,
    ...commandReferenceLines(table),
    ...statusReferenceLines(appStatusTables(registry, app)),
  ];
}

export function buildAppReference(registry: ApduRegistry, apps: readonly string[]): string | null {
  const present = [...new Set(apps)].filter(isPromptSafeLiteral).sort();
  if (present.length === 0) return null;
  return [
    "<reference_apps>",
    ...present.flatMap(app => appLines(registry, app)),
    "</reference_apps>",
  ].join("\n");
}
