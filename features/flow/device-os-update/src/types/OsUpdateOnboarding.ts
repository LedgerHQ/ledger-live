import type { OsUpdate } from "@domain/entity-device-os-update";

export type OsUpdateOnboarding = Readonly<{
  sessionId: string;
  osUpdates: OsUpdate[];
  phase: "beforeSetup" | "afterSetup";
  osVersionFrom?: string;
}>;
