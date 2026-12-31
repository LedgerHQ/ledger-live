import { ThemeProvider } from "@ledgerhq/lumen-ui-react";
import { Logs } from "@devtools/logs";

/** The DevTools logs tool on its own, for Customer Support to read exported files. */
export default function LogsViewerPage() {
  return (
    <ThemeProvider colorScheme="system">
      <main className="flex h-screen flex-col bg-canvas">
        <Logs />
      </main>
    </ThemeProvider>
  );
}
