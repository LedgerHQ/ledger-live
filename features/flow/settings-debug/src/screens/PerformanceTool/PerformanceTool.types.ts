export type PerformanceToolProps = Readonly<{
  startupTime: number;
  origin: "process" | "js" | "development";
  events: readonly Readonly<{ event: string; time: number; count: number }>[];
}>;
