export const STATUSES = Object.freeze(["pending", "in sync", "out of sync"]);
const NONE = "—";
const BASELINE_MARKER = /<!--\s*baseline-sha:\s*([0-9a-f]{7,40})\s*-->/;
const UNCOMMITTED_LINE = /^\| Uncommitted changes \| (.+?) \|$/m;
const SKILL = "/e2e-mobile-detox-wdio-review";

function splitRow(line) {
  return line
    .trim()
    .replace(/^\||\|$/g, "")
    .split(/(?<!\\)\|/)
    .map(cell => cell.trim().replace(/\\([\\|])/g, "$1"));
}

function unwrapCode(cell) {
  return cell === NONE ? null : cell.replace(/^`|`$/g, "");
}

export function parseReport(text) {
  const baselineSha = text.match(BASELINE_MARKER)?.[1] ?? null;
  const uncommitted = (text.match(UNCOMMITTED_LINE)?.[1] ?? "none") !== "none";
  const rows = [];
  const specsSection = text.split(/^## Specs\s*$/m)[1]?.split(/^## /m)[0] ?? "";
  for (const line of specsSection.split("\n")) {
    if (!line.startsWith("|") || /^\|\s*-/.test(line) || line.startsWith("| Detox spec")) continue;
    const [detoxSpec, wdioSpec, area, , status, findings = ""] = splitRow(line);
    const detox = unwrapCode(detoxSpec);
    const wdio = unwrapCode(wdioSpec);
    rows.push({
      key: detox ?? wdio,
      detoxSpec: detox,
      wdioSpec: wdio,
      area,
      status,
      findings: findings
        ? findings
            .split("<br>")
            .map(f => f.trim())
            .filter(Boolean)
        : [],
    });
  }
  return { baselineSha, uncommitted, rows };
}

export class VerdictError extends Error {}

export function applyVerdicts(collected, verdicts = [], { allowProvisional = false } = {}) {
  const byKey = new Map(verdicts.map(verdict => [verdict.key, verdict]));
  for (const key of byKey.keys()) {
    if (!collected.rows.some(row => row.key === key))
      throw new VerdictError(`Verdict for unknown spec: ${key}`);
  }
  return collected.rows.map(row => {
    const verdict = byKey.get(row.key);
    if (!verdict) {
      if (row.needsReview && !allowProvisional) {
        throw new VerdictError(`Missing verdict for ${row.key}: every reviewed spec needs one`);
      }
      return { ...row, findings: [...row.deterministic, ...row.candidates, ...row.findings] };
    }
    if (!STATUSES.includes(verdict.status)) {
      throw new VerdictError(`Unknown status "${verdict.status}" for ${row.key}`);
    }
    if (row.deterministic.length && verdict.status !== "out of sync") {
      throw new VerdictError(
        `${row.key} has findings that cannot be cleared (${row.deterministic.join("; ")}): status must be "out of sync"`,
      );
    }
    if (verdict.status !== "out of sync" && verdict.findings?.length) {
      throw new VerdictError(
        `${row.key} is "${verdict.status}" but has findings: use "out of sync"`,
      );
    }
    return {
      ...row,
      status: verdict.status,
      findings: [...row.deterministic, ...(verdict.findings ?? [])],
    };
  });
}

function escapeCell(value) {
  return String(value).replace(/[\\|]/g, "\\$&").replace(/\n/g, " ");
}

function code(value) {
  return value ? `\`${value}\`` : NONE;
}

function summaryTable(rows) {
  const lines = ["| Status | Specs |", "| --- | ---: |"];
  for (const status of STATUSES)
    lines.push(`| ${status} | ${rows.filter(r => r.status === status).length} |`);
  lines.push(`| **total** | **${rows.length}** |`);
  return lines.join("\n");
}

function areaTable(rows) {
  const areas = [...new Set(rows.map(r => r.area))].sort();
  const lines = [
    `| Area | ${STATUSES.join(" | ")} |`,
    `| --- |${STATUSES.map(() => " ---: |").join("")}`,
  ];
  for (const area of areas) {
    const counts = STATUSES.map(
      status => rows.filter(r => r.area === area && r.status === status).length,
    );
    lines.push(`| ${area} | ${counts.map(c => (c ? c : "")).join(" | ")} |`);
  }
  return lines.join("\n");
}

function specsTable(rows) {
  const lines = [
    "| Detox spec | WDIO spec | Area | TMS | Status | Findings |",
    "| --- | --- | --- | --- | --- | --- |",
  ];
  for (const row of rows) {
    lines.push(
      `| ${code(row.detoxSpec)} | ${code(row.wdioSpec)} | ${row.area} | ${row.tms.join(", ") || NONE} | ${row.status} | ${row.findings.map(escapeCell).join("<br>")} |`,
    );
  }
  return lines.join("\n");
}

function headerTable(meta) {
  const uncommitted = meta.uncommitted.length
    ? `yes, compared as on disk: ${meta.uncommitted.map(p => `\`${p}\``).join(", ")}`
    : "none";
  const check =
    meta.mode === "full"
      ? `Full check (${meta.modeReason})`
      : `Narrowed check (${meta.modeReason})`;
  return [
    "| | |",
    "| --- | --- |",
    `| Generated | ${meta.generatedAt} |`,
    `| Commit | \`${meta.sha}\` |`,
    `| Uncommitted changes | ${uncommitted} |`,
    `| Check | ${check} |`,
    `| Detox suite | \`${meta.detoxRoot}\` |`,
    `| WDIO suite | \`${meta.wdioRoot}\` |`,
  ].join("\n");
}

function notesSection(notes) {
  const lines = [];
  if (notes.unusedWdioUserdata.length) {
    lines.push(
      `- WDIO \`userdata/\` files no WDIO spec loads: ${notes.unusedWdioUserdata.map(f => `\`${f}\``).join(", ")}.`,
    );
  }
  if (notes.dynamicUserdata.length) {
    lines.push("- User data chosen at runtime, so not checked:");
    for (const entry of notes.dynamicUserdata) lines.push(`  - ${escapeCell(entry)}`);
  }
  return lines.length ? lines.join("\n") : "None.";
}

const LEGEND = `## Reading this report

One row per Detox spec, plus one per WDIO spec that has no Detox original. Paths are relative to each suite's \`specs/\` folder.

| Column | Meaning |
| --- | --- |
| Detox spec | The spec in the Detox suite, the source of truth. ${NONE} when it has none. |
| WDIO spec | Its copy in the WDIO suite. ${NONE} when not migrated yet. |
| Area | The Detox subfolder the spec sits in. |
| TMS | The B2CQA test ids the spec reports to. |
| Status | One value for both platforms, the worst of the two. |
| Findings | Why the status is not \`in sync\`. \`[iOS]\` or \`[Android]\` marks a finding that applies to one platform only. |

| Status | Meaning |
| --- | --- |
| pending | The Detox spec has no WDIO copy yet. |
| in sync | The WDIO copy covers the same scenarios, steps and assertions, and uses the same user data. |
| out of sync | The WDIO copy exists but differs. The Findings column says how: a different scope, a Detox change not carried across, stale user data, a Detox spec deleted or renamed, or a WDIO spec with no Detox original. |`;

export function renderReport(meta, rows, notes) {
  return `<!-- baseline-sha: ${meta.sha} -->

# Detox to WDIO migration report

> Generated by the \`${SKILL}\` skill. Do not edit by hand: run \`${SKILL}\` to refresh it.

${headerTable(meta)}

## Summary

${summaryTable(rows)}

${areaTable(rows)}

## Specs

${specsTable(rows)}

## Notes

${notesSection(notes)}

${LEGEND}
`;
}
