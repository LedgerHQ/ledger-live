export type OsUpdateOnboarding = Readonly<{
  sessionId: string;
  phase: "beforeSetup" | "afterSetup";
  osVersionFrom?: string;
}>;
