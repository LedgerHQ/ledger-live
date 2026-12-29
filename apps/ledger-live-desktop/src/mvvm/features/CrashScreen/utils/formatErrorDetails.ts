export function formatErrorDetails(error: Error | undefined): string {
  if (!error) return "bad error";

  const lines: string[] = [];
  if (error.message) lines.push(error.message);
  if (error.stack) {
    lines.push(error.stack);
  } else {
    if (error.name) lines.push(error.name);
    lines.push("no call stack available :(");
  }
  return lines.join("\n");
}
