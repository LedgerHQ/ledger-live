import path from "node:path";
import {
  addDescription,
  addFeature,
  addLabel,
  addLink,
  addOwner,
  addSubSuite,
  addSuite,
  addTag,
} from "@wdio/allure-reporter";
import type { Team } from "@ledgerhq/live-e2e-shared/enum/Team";
import type { PlacementOptions } from "@ledgerhq/live-e2e-shared/enum/TestFolder";

const JIRA_BROWSE_URL = "https://ledgerhq.atlassian.net/browse";
const suiteDescriptionParagraphs: string[] = [];
const testDescriptionParagraphs: string[] = [];
let defaultFileParagraph: string | undefined;
let descriptionScope: "suite" | "test" = "test";

export function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/**
 * Sets team ownership (`owner` and `feature`) and optional suite nesting (`folder` / `scenario`).
 * Avoids `addParentSuite` because `@wdio/allure-reporter` already sets `parentSuite` from `describe`.
 */
export async function setTeamOwner(team: Team, options?: PlacementOptions): Promise<void> {
  await addOwner(team);
  await addFeature(team);
  if (options?.folder) {
    await addSuite(options.folder);
  }
  if (options?.scenario) {
    await addSubSuite(options.scenario);
  }
}

/** Adds Jira/TMS links (displayed as the issue key) and matching `tms:<KEY>` tags for Allure 3. */
export async function addTmsLinks(tmsLinks: string[]): Promise<void> {
  for (const link of tmsLinks) {
    await addLink(`${JIRA_BROWSE_URL}/${link}`, link, "tms");
    await addTag(`tms:${link}`);
  }
}

/** Adds Jira issue links (displayed as the issue key) and matching `issue:<KEY>` tags for Allure 3. */
export async function addIssueLinks(issues: string[]): Promise<void> {
  for (const issue of issues) {
    await addLink(`${JIRA_BROWSE_URL}/${issue}`, issue, "issue");
    await addTag(`issue:${issue}`);
  }
}

export async function addTestTags(tags: string[]): Promise<void> {
  for (const tag of tags) {
    await addTag(tag);
  }
}

export function setDescriptionScope(scope: "suite" | "test"): void {
  descriptionScope = scope;
}

export function resetTestDescriptionHtml(): void {
  defaultFileParagraph = undefined;
  testDescriptionParagraphs.length = 0;
}

export function resetSuiteDescriptionHtml(): void {
  suiteDescriptionParagraphs.length = 0;
  resetTestDescriptionHtml();
  descriptionScope = "test";
}

async function renderDescriptionHtml(): Promise<void> {
  const blocks = new Set<string>();
  if (defaultFileParagraph) {
    blocks.add(defaultFileParagraph);
  }
  for (const block of suiteDescriptionParagraphs) {
    blocks.add(block);
  }
  for (const block of testDescriptionParagraphs) {
    blocks.add(block);
  }
  if (blocks.size > 0) {
    await addDescription([...blocks].join("\n"), "html");
  }
}

/**
 * Appends a deduplicated HTML block to the current suite or test's Allure description.
 * `@wdio/allure-reporter`'s `addDescription` replaces the previous description, so we accumulate
 * suite-level blocks (e.g. Speculos started in `before()`) separately from per-test blocks and
 * replay them for every test in the suite.
 */
export async function appendDescriptionHtml(html: string): Promise<void> {
  const target =
    descriptionScope === "suite" ? suiteDescriptionParagraphs : testDescriptionParagraphs;
  if (!target.includes(html)) {
    target.push(html);
  }
  await renderDescriptionHtml();
}

/** Attaches default per-test metadata (host, sourceFile, test file / shard description). */
export async function applyDefaultTestMetadata(specFile?: string): Promise<void> {
  descriptionScope = "test";

  if (process.env.RUNNER_NAME) {
    addLabel("host", process.env.RUNNER_NAME);
  }

  if (specFile) {
    const fileName = path.basename(specFile);
    addLabel("sourceFile", fileName);

    const shortName = fileName.replace(/(?:\.spec)?\.[^.]+$/, "") || "unknown";
    const shardIndex = process.env.SHARD_INDEX;
    const shardLine = shardIndex ? `<br>🔢 Shard: ${escapeHtml(shardIndex)}` : "";
    defaultFileParagraph = `<p>📄 Test file: ${escapeHtml(shortName)}${shardLine}</p>`;
  }

  await renderDescriptionHtml();
}
