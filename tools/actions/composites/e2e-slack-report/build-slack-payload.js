#!/usr/bin/env node
"use strict";

/**
 * Build the Slack `chat.postMessage` payload for an E2E test report (mobile or desktop).
 *
 * Shared by the mobile (`report-on-slack`) and desktop (`notify-to-slack`) e2e workflows.
 * `modelFromEnv` reads the flat scalar inputs the composite forwards via `env:`; a row is
 * included only when its `label` is non-empty (that is how callers drop a platform, e.g.
 * mobile `tests_type: iOS Only` or desktop single-device runs). `buildSlackPayload` turns
 * the model into the Slack Block Kit attachment.
 *
 * Run locally: node build-slack-payload.js   (prints a sample payload built from the env)
 * From actions/github-script: require this file, call buildSlackPayload(modelFromEnv(process.env)).
 */

const GREEN = "#33FF39";
const RED = "#FF333C";
const GREY = "#808080";

/**
 * Build the list of result rows from ROW{1,2,3,4}_* env vars. A row with an empty label is skipped.
 * @param {NodeJS.ProcessEnv} env
 */
function rowsFromEnv(env) {
  const rows = [];
  for (const i of [1, 2, 3, 4]) {
    const label = env[`ROW${i}_LABEL`];
    if (!label) continue;
    rows.push({
      emoji: env[`ROW${i}_EMOJI`] || "",
      label,
      flags: env[`ROW${i}_FLAGS`] || "",
      // Shown after the label (mobile). Desktop leaves this empty and bakes the device into
      // the label instead (e.g. "linux (nanoSP)").
      device: env[`ROW${i}_DEVICE`] || "",
      summary: env[`ROW${i}_SUMMARY`] || "No test results",
      reportUrl: env[`ROW${i}_REPORT_URL`] || "",
      status: env[`ROW${i}_STATUS`] || "",
      missingShards: env[`ROW${i}_MISSING_SHARDS`] || "",
      qaaUrl: env[`ROW${i}_QAA_URL`] || "",
    });
  }
  return rows;
}

/**
 * Assemble the message model from the flat env vars forwarded by the composite.
 * @param {NodeJS.ProcessEnv} env
 */
function modelFromEnv(env) {
  const smokeSuffix = env.SMOKE_TESTS === "true" ? " (Smoke Tests)" : "";
  return {
    product: env.PRODUCT || "",
    ref: env.REF || "",
    smokeSuffix,
    headerDevices: env.HEADER_DEVICES || "",
    runUrl: env.RUN_URL || "",
    rows: rowsFromEnv(env),
  };
}

/** `<emoji> *<label>*  ·  `<device>`  ·  FF '<flags>'`, keeping only the parts that are set. */
function rowTitle(row) {
  const parts = [`${row.emoji ? `${row.emoji} ` : ""}*${row.label}*`];
  if (row.device) parts.push(`\`${row.device}\``);
  if (row.flags) parts.push(`FF '${row.flags}'`);
  return parts.join("  ·  ");
}

/**
 * Turn "❌ 19 passed, 7 failed, 0 broken, 12 skipped, 38 total" into "19 passed, *7 failed*, 12 skipped".
 * Zero counts and the total are dropped; failed and broken counts are bold. Anything that is not an
 * Allure summary is returned unchanged.
 */
function compactSummary(summary) {
  const counts = {};
  const re = /(\d+)\s+(passed|failed|broken|skipped)/g;
  let match;
  let matched = false;
  while ((match = re.exec(summary)) !== null) {
    matched = true;
    counts[match[2]] = Number(match[1]);
  }
  if (!matched) return summary;
  const parts = ["passed", "failed", "broken", "skipped"].flatMap(key => {
    const count = counts[key] || 0;
    if (count === 0) return [];
    const text = `${count} ${key}`;
    return key === "failed" || key === "broken" ? [`*${text}*`] : [text];
  });
  return parts.length > 0 ? parts.join(", ") : "No test results";
}

/**
 * Green only when every included row succeeded. Red when any included row did not — a failure
 * OR a missing status (e.g. a dual run where one device produced no results): a rendered row that
 * reports nothing must not be able to leave the bar green. Grey only when no included row reported
 * any status at all (e.g. a single-device desktop run with no results).
 */
function attachmentColor(rows) {
  if (rows.length === 0 || rows.every(r => !r.status)) return GREY;
  return rows.every(r => r.status === "success") ? GREEN : RED;
}

/**
 * @param {ReturnType<typeof modelFromEnv>} model
 * @returns {{ text: string, attachments: Array<object> }} Slack payload without `channel`.
 */
function buildSlackPayload(model) {
  const { product, ref, smokeSuffix, headerDevices, runUrl, rows } = model;
  // A product that already starts with its own emoji (WDIO) keeps it; the others get the Ledger logo.
  const title = product.startsWith(":")
    ? `${product}${smokeSuffix}`
    : `:ledger-logo: ${product}${smokeSuffix}`;
  const devices = (headerDevices || "").trim();
  const context = devices ? `Branch: \`${ref}\`  ·  ${devices}` : `Branch: \`${ref}\``;

  const blocks = [
    {
      type: "header",
      text: {
        type: "plain_text",
        text: title,
        emoji: true,
      },
    },
    {
      type: "context",
      elements: [{ type: "mrkdwn", text: context }],
    },
    { type: "divider" },
  ];

  // One block per row: title and summary on the left, the row's Allure report button on the right.
  rows.forEach((row, i) => {
    const section = {
      type: "section",
      text: { type: "mrkdwn", text: `${rowTitle(row)}\n${compactSummary(row.summary)}` },
    };
    if (row.qaaUrl) {
      section.accessory = {
        type: "button",
        text: { type: "plain_text", text: "Allure Report", emoji: true },
        url: row.qaaUrl,
        action_id: `allure_report_${i}`,
      };
    }
    blocks.push(section);
  });

  for (const row of rows) {
    if (!row.missingShards) continue;
    blocks.push({
      type: "section",
      text: {
        type: "mrkdwn",
        text: `⚠️ *Warning*: ${row.label} - Missing results for shard(s): ${row.missingShards}.`,
      },
    });
  }

  blocks.push({ type: "divider" });

  // Footer: legacy Allure links (when a row has one), then the workflow run.
  const footer = [];
  const legacyLinks = rows
    .filter(row => row.reportUrl)
    .map(row => `<${row.reportUrl}|${row.emoji ? `${row.emoji} ` : ""}${row.label}>`);
  if (legacyLinks.length > 0) footer.push(`Legacy Allure: ${legacyLinks.join(" · ")}`);
  footer.push(`<${runUrl}|View workflow run>`);
  blocks.push({
    type: "context",
    elements: [{ type: "mrkdwn", text: footer.join("   ·   ") }],
  });

  return {
    text: " ",
    attachments: [
      {
        color: attachmentColor(rows),
        fallback: `${product} tests results on ${ref}${smokeSuffix}`,
        blocks,
      },
    ],
  };
}

module.exports = { modelFromEnv, buildSlackPayload };

if (require.main === module) {
  const payload = buildSlackPayload(modelFromEnv(process.env));
  console.log(JSON.stringify(payload, null, 2));
}
