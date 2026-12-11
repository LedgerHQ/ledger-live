import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { device } from "detox";
import { allure } from "jest-allure2-reporter/api";

const execFileAsync = promisify(execFile);

const XCRUN = "/usr/bin/xcrun";
const LOG_WINDOW = "5m";
const LOG_QUERY_TIMEOUT_MS = 30_000;
const MAX_OUTPUT_BYTES = 4 * 1024 * 1024;

const WEBKIT_PROCESS_EVENTS_PREDICATE = [
  'process == "ledgerlivemobile"',
  'subsystem == "com.apple.WebKit"',
  [
    'eventMessage CONTAINS[c] "processDidTerminate"',
    'eventMessage CONTAINS "tryReloadAfterProcessTermination"',
    'eventMessage CONTAINS "WebProcessProxy::didClose"',
  ].join(" OR "),
]
  .map(clause => `(${clause})`)
  .join(" AND ");

/**
 * Attaches WebKit's own record of the app's web content processes ending: when, why
 * (`reason=Crash`, a memory limit...) and whether WebKit reloaded the page.
 */
export async function attachWebKitProcessEvents(): Promise<void> {
  if (device.getPlatform() !== "ios") return;
  const { stdout } = await execFileAsync(
    XCRUN,
    [
      "simctl",
      "spawn",
      device.id,
      "log",
      "show",
      "--last",
      LOG_WINDOW,
      "--style",
      "compact",
      "--predicate",
      WEBKIT_PROCESS_EVENTS_PREDICATE,
    ],
    { timeout: LOG_QUERY_TIMEOUT_MS, maxBuffer: MAX_OUTPUT_BYTES },
  );
  const events = stdout
    .split("\n")
    .filter(line => line.includes("ledgerlivemobile["))
    .join("\n");
  await allure.attachment(
    "WebKit content process events",
    events || `No web content process ended in the last ${LOG_WINDOW}`,
    "text/plain",
  );
}
