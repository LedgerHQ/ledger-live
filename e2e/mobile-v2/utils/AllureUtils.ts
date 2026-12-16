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
const descriptionParagraphs: string[] = [];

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

export function resetDescriptionHtml(): void {
  descriptionParagraphs.length = 0;
}

/**
 * Appends a deduplicated HTML block to the current test's Allure description.
 * `@wdio/allure-reporter`'s `addDescription` replaces the previous description, so we accumulate blocks here.
 */
export async function appendDescriptionHtml(html: string): Promise<void> {
  if (!descriptionParagraphs.includes(html)) {
    descriptionParagraphs.push(html);
  }
  await addDescription(descriptionParagraphs.join("\n"), "html");
}

/** Attaches default per-test metadata (host, sourceFile, test file / shard description). */
export async function applyDefaultTestMetadata(specFile?: string): Promise<void> {
  resetDescriptionHtml();

  if (process.env.RUNNER_NAME) {
    addLabel("host", process.env.RUNNER_NAME);
  }

  if (specFile) {
    const fileName = path.basename(specFile);
    addLabel("sourceFile", fileName);

    const shortName = fileName.replace(/(?:\.spec)?\.[^.]+$/, "") || "unknown";
    const shardIndex = process.env.SHARD_INDEX;
    const shardLine = shardIndex ? `<br>🔢 Shard: ${escapeHtml(shardIndex)}` : "";
    await appendDescriptionHtml(`<p>📄 Test file: ${escapeHtml(shortName)}${shardLine}</p>`);
  }
}
