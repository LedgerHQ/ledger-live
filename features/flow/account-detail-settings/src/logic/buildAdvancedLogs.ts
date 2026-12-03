export type AdvancedLogs = Readonly<Record<string, unknown>>;

export function buildAdvancedLogs(logs: AdvancedLogs): string {
  return JSON.stringify(logs, null, 2);
}
