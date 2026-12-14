import path from "node:path";
import {
  addDescription,
  addIssue,
  addLabel,
  addOwner,
  addParentSuite,
  addSubSuite,
  addSuite,
  addTag,
  addTestId,
  DescriptionType,
} from "@wdio/allure-reporter";
import type { Team } from "@ledgerhq/live-e2e-shared/enum/Team";
import type { PlacementOptions } from "@ledgerhq/live-e2e-shared/enum/TestFolder";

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
 * Sets team ownership and Allure suite hierarchy:
 * Team / Folder, or Team / Folder / Scenario.
 */
export async function setTeamOwner(team: Team, options?: PlacementOptions): Promise<void> {
  await addOwner(team);
  await addParentSuite(team);
  if (options?.scenario) {
    await addSuite(options.folder);
    await addSubSuite(options.scenario);
  } else if (options) {
    await addSubSuite(options.folder);
  }
}

/** Adds Jira/TMS links and matching `tms:<KEY>` tags for the Allure 3 Tags filter. */
export async function addTmsLinks(tmsLinks: string[]): Promise<void> {
  for (const link of tmsLinks) {
    await addTestId(link);
    await addTag(`tms:${link}`);
  }
}

/** Adds Jira issue links and matching `issue:<KEY>` tags for the Allure 3 Tags filter. */
export async function addIssueLinks(issues: string[]): Promise<void> {
  for (const issue of issues) {
    await addIssue(issue);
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
  await addDescription(descriptionParagraphs.join("\n"), DescriptionType.HTML);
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
