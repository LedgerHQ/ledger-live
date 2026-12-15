import { ElectronApplication, Page, TestInfo } from "@playwright/test";
import { promisify } from "util";
import { readFile } from "fs";
import { takeScreenshot, drainSpeculosScreenshots } from "@ledgerhq/live-e2e-shared/speculos";
import { fetchSpeculinhoLogs } from "@ledgerhq/live-e2e-shared/speculosCI";
import { getEnv, setEnv } from "@shared/env";
import { listen } from "@ledgerhq/logs";
import * as allure from "allure-js-commons";
import { isLastRetry } from "tests/utils/testInfoUtils";
import { PageLogCollector } from "tests/utils/pageLogCollector";
import { Drawer } from "tests/component/drawer.component";
import { TIMEOUT } from "@ledgerhq/live-e2e-shared/timeouts";
import { Team } from "@ledgerhq/live-e2e-shared/enum/Team";
import type { PlacementOptions } from "@ledgerhq/live-e2e-shared/enum/TestFolder";

const readFileAsync = promisify(readFile);

type AttachIfExistsOptions = {
  testInfo: TestInfo;
  name: string;
  filePath: string;
  contentType: string;
};

type ReportCliOutcomeOptions = {
  label: string;
  status: string;
  buildPayload: () => unknown;
  httpTrace: string[];
};

type CaptureArtifactsOptions = {
  page: Page;
  testInfo: TestInfo;
  electronApp: ElectronApplication;
  takeSpeculosScreenshot: boolean;
  webviewCollector?: PageLogCollector;
  appCollector?: PageLogCollector;
};

async function attachIfExists(options: AttachIfExistsOptions) {
  const { testInfo, name, filePath, contentType } = options;
  try {
    const data = await readFileAsync(filePath);
    await testInfo.attach(name, { body: data, contentType });
  } catch {
    // File does not exist → silently ignore
  }
}

export async function runCliStep<T>(label: string, fn: () => Promise<T>): Promise<T> {
  return allure.step(`CLI: ${label}`, async () => {
    const httpTrace: string[] = [];
    const prevNetworkLogs = getEnv("ENABLE_NETWORK_LOGS");
    setEnv("ENABLE_NETWORK_LOGS", true);
    // log `message` only — `data` may carry JWTs/secrets
    const unsubscribe = listen(({ type, message, date }) => {
      if (type.startsWith("network")) {
        httpTrace.push(`${date.toISOString()} [${type}] ${message ?? ""}`);
      }
    });
    try {
      const result = await fn();
      await reportCliOutcome({
        label,
        status: "result",
        buildPayload: () => redactSecrets(result),
        httpTrace,
      });
      return result;
    } catch (error) {
      await reportCliOutcome({
        label,
        status: "FAILED",
        buildPayload: () => serializeCliError(error),
        httpTrace,
      });
      throw error;
    } finally {
      try {
        unsubscribe();
      } catch {
        // ignore
      }
      setEnv("ENABLE_NETWORK_LOGS", prevNetworkLogs);
    }
  });
}

const SECRET_KEYS = new Set(["privatekey", "privateKey", "walletSyncEncryptionKey"]);

function redactSecrets(value: unknown): unknown {
  if (typeof value === "string") {
    try {
      return JSON.stringify(redactSecrets(JSON.parse(value)), null, 2);
    } catch {
      return value;
    }
  }
  if (Array.isArray(value)) return value.map(redactSecrets);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [
        k,
        SECRET_KEYS.has(k) ? "[REDACTED]" : redactSecrets(v),
      ]),
    );
  }
  return value;
}

// reporting must never flip the command's pass/fail outcome, so payload building runs here too
// Attached to the report only: printing here floods the console when specs run in parallel.
async function reportCliOutcome(options: ReportCliOutcomeOptions) {
  const { label, status, buildPayload, httpTrace } = options;
  try {
    const payload = buildPayload();
    // No timing in the title — Allure records the step duration separately, and a stable
    // title lets repeated commands group under one name (QAA-1433).
    const title = `CLI ${label} — ${status}`;
    if (typeof payload === "string") {
      await allure.attachment(title, payload, "text/plain");
    } else {
      await allure.attachment(title, JSON.stringify(payload ?? null, null, 2), "application/json");
    }
    if (httpTrace.length) {
      await allure.attachment(`CLI ${label} — HTTP trace`, httpTrace.join("\n"), "text/plain");
    }
  } catch {
    // ignore
  }
}

function serializeCliError(error: unknown) {
  // status/url/method are own-enumerable on LedgerAPI5xx; message is not
  const fields = error && typeof error === "object" ? { ...error } : {};
  return {
    message: error instanceof Error ? error.message : String(error),
    ...fields,
  };
}

export async function addTmsLink(ids: string[]) {
  await allure.links(...ids.map(id => ({ url: id, type: "tms" })));
  await allure.tags(...ids.map(id => `tms:${id}`));
}

export async function addBugLink(ids: string[]) {
  await allure.links(...ids.map(id => ({ url: id, type: "issue" })));
  await allure.tags(...ids.map(id => `issue:${id}`));
}

export async function addAnnotationLinks(annotations: TestInfo["annotations"]) {
  const idsOf = (type: string) => [
    ...new Set(
      annotations
        .filter(annotation => annotation.type === type)
        .flatMap(annotation => (annotation.description ?? "").split(","))
        .map(id => id.trim())
        .filter(Boolean),
    ),
  ];
  await addTmsLink(idsOf("TMS"));
  await addBugLink(idsOf("BUG"));
}

export async function addTeamOwner(team: Team) {
  const teamString = team.toString();
  await allure.owner(teamString);
  await allure.parentSuite(teamString);
  await allure.feature(teamString);
}

export const TEAM_OWNER_ANNOTATION_TYPE = "allure.label.owner";

// Describe details that place a test in the Allure tree as Team / Folder / test, or
// Team / Folder / Scenario / test. Annotations are read when the test starts, so they also reach
// tests skipped before any fixture runs, and the subSuite overrides the describe path
// allure-playwright would put there.
const TEAM_LABEL_TYPES = [
  TEAM_OWNER_ANNOTATION_TYPE,
  "allure.label.parentSuite",
  "allure.label.feature",
];

export function ownedBy(team: Team, options: PlacementOptions) {
  const { folder, scenario } = options;
  const levels = scenario
    ? [
        { type: "allure.label.suite", description: folder },
        { type: "allure.label.subSuite", description: scenario },
      ]
    : [{ type: "allure.label.subSuite", description: folder }];
  return {
    annotation: [...TEAM_LABEL_TYPES.map(type => ({ type, description: team })), ...levels],
  };
}

export async function attachMergedFeatureFlags(
  testInfo: TestInfo,
  mergedFeatureFlags: unknown,
): Promise<void> {
  await testInfo.attach("Merged Feature Flags", {
    body: Buffer.from(JSON.stringify(mergedFeatureFlags, null, 2)),
    contentType: "application/json",
  });
}

/** Speculinho keeps the emulator output of a remote device; fetch it before the release. */
export async function attachSpeculinhoLogs(testInfo: TestInfo, deviceId: string): Promise<void> {
  await testInfo.attach(`Speculos ${deviceId} logs`, {
    body: await fetchSpeculinhoLogs(deviceId),
    contentType: "text/plain",
  });
}

async function attachSpeculosScreenshots(testInfo: TestInfo): Promise<void> {
  const speculosPort = getEnv("SPECULOS_API_PORT");
  const navigatedScreenshots = drainSpeculosScreenshots(speculosPort);

  let screenshots: Buffer[];
  if (navigatedScreenshots.length > 0) {
    screenshots = navigatedScreenshots;
  } else {
    const fallback = await takeScreenshot();
    screenshots = fallback ? [fallback] : [];
  }

  if (screenshots.length === 0) {
    console.warn(
      "[captureArtifacts] No Speculos screenshots available — Speculos may be unreachable",
    );
  } else if (screenshots.length === 1) {
    await testInfo.attach("Speculos Screenshot", {
      body: screenshots[0],
      contentType: "image/png",
    });
  } else {
    const images = screenshots
      .map(
        (s, i) =>
          `<figure>
            <figcaption>Screen ${i + 1} / ${screenshots.length}</figcaption>
            <img src="data:image/png;base64,${s.toString("base64")}" />
          </figure>`,
      )
      .join("\n");
    const html = `<!DOCTYPE html><html><head><style>
      body { background:#1a1a1a; margin:0; padding:12px; display:flex; flex-wrap:wrap; gap:12px; font-family:monospace; }
      figure { margin:0; }
      figcaption { color:#aaa; font-size:11px; text-align:center; padding:4px 0; }
      img { display:block; image-rendering:pixelated; border:1px solid #444; }
    </style></head><body>${images}</body></html>`;
    await testInfo.attach("Speculos Screenshots", {
      body: Buffer.from(html),
      contentType: "text/html",
    });
  }
}

export async function captureArtifacts(options: CaptureArtifactsOptions) {
  const { page, testInfo, electronApp, takeSpeculosScreenshot, webviewCollector, appCollector } =
    options;
  // A swap device step stops as soon as swap init fails, while the error drawer still slides in.
  if (webviewCollector?.getSwapInitFailure()) {
    try {
      await new Drawer(page).waitForDrawerToBeVisible(TIMEOUT.small);
    } catch {
      // Best effort: the screenshot is still worth taking without the drawer.
    }
  }

  const screenshot = await page.screenshot();
  await testInfo.attach("App Screenshot", { body: screenshot, contentType: "image/png" });

  if (takeSpeculosScreenshot) {
    await attachSpeculosScreenshots(testInfo);
  }

  if (isLastRetry(testInfo)) {
    const filePath = `tests/artifacts/${testInfo.title.replace(/[^a-zA-Z0-9]/g, " ")}.json`;

    await page.evaluate(filePath => window.saveLogs(filePath), filePath);

    await testInfo.attach("Test logs", {
      path: filePath,
      contentType: "application/json",
    });

    await attachIfExists({
      testInfo,
      name: "Network failures",
      filePath: testInfo.outputPath("network.log"),
      contentType: "text/plain",
    });
  }

  if (webviewCollector) {
    await testInfo.attach("Webview Console Logs", {
      body: Buffer.from(webviewCollector.getFormattedConsoleLogs()),
      contentType: "text/plain",
    });

    await testInfo.attach("Webview Network Logs", {
      body: Buffer.from(webviewCollector.getFormattedNetworkLogs()),
      contentType: "application/json",
    });

    // Surface the swap-init root cause (QAA-1326) front-and-center: the failing
    // custom.exchange.swap error is otherwise buried in the full console dump above.
    const swapInitError = webviewCollector.getSwapInitError();
    if (swapInitError) {
      await testInfo.attach("⚠️ Swap-init error", {
        body: Buffer.from(swapInitError),
        contentType: "text/plain",
      });
    }
  }

  if (appCollector) {
    await testInfo.attach("App Network Logs", {
      body: Buffer.from(appCollector.getFormattedNetworkLogs()),
      contentType: "application/json",
    });
  }

  const video = page.video();
  const videoPath = video ? await video.path() : null;
  if (videoPath) {
    await electronApp.close();
    console.log(`Video for test recorded at: ${videoPath}\n`);
    const videoData = await readFileAsync(videoPath);
    await testInfo.attach("Test Video", { body: videoData, contentType: "video/webm" });
  }
}
