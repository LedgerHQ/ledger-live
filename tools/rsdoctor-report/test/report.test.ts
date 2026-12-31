import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, describe, it } from "node:test";
import { markdownOf, type RunContext, slackPayloadOf } from "../src/report.ts";
import { sizeOf, sizesIn } from "../src/summarise.ts";

const MB = 1_000_000;

const report = (assets: { path: string; size: number; gzipSize: number; chunk: string }[]) => ({
  data: {
    chunkGraph: {
      assets: assets.map(({ chunk, ...asset }) => ({ ...asset, chunks: [chunk] })),
      chunks: [
        { id: "main", initial: true },
        { id: "lazy", initial: false },
      ],
    },
  },
});

const context = (current: RunContext["current"]["sizes"]): RunContext => ({
  repoUrl: "https://github.com/LedgerHQ/ledger-live",
  runUrl: "https://github.com/LedgerHQ/ledger-live/actions/runs/1",
  days: 7,
  baselineFromDays: true,
  current: { ref: "develop", sha: "b".repeat(40), sizes: current },
  baseline: {
    ref: "develop",
    sha: "a".repeat(40),
    sizes: { "desktop-renderer": { total: 88 * MB, gzip: 17 * MB, initialJs: 26 * MB } },
  },
});

describe("sizeOf", () => {
  it("counts only JavaScript of initial chunks as initial JS", () => {
    const size = sizeOf(
      report([
        { path: "main.bundle.js", size: 300, gzipSize: 100, chunk: "main" },
        { path: "lazy.js", size: 200, gzipSize: 50, chunk: "lazy" },
        { path: "logo.png", size: 500, gzipSize: 500, chunk: "main" },
      ]),
    );
    assert.deepEqual(size, { total: 1000, gzip: 650, initialJs: 300 });
  });
});

describe("sizesIn", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "rsdoctor-report-"));
  after(() => rmSync(dir, { recursive: true, force: true }));

  it("names each bundle after its report folder", () => {
    mkdirSync(path.join(dir, "desktop-main"));
    writeFileSync(
      path.join(dir, "desktop-main", "rsdoctor-data.json"),
      JSON.stringify(report([{ path: "main.bundle.js", size: 10, gzipSize: 5, chunk: "main" }])),
    );
    assert.deepEqual(sizesIn(dir), { "desktop-main": { total: 10, gzip: 5, initialJs: 10 } });
  });

  it("reads a missing download as no bundles", () => {
    assert.deepEqual(sizesIn(path.join(dir, "absent")), {});
  });
});

describe("slackPayloadOf", () => {
  it("names the bundles over the limit in the headline", () => {
    const payload = slackPayloadOf(
      context({ "desktop-renderer": { total: 88 * MB, gzip: 17 * MB, initialJs: 32 * MB } }),
      "C05FKJ7DFAP",
    );
    assert.equal(payload.channel, "C05FKJ7DFAP");
    assert.equal(payload.text, "📦 Bundle sizes: 1 bundle over the growth limit");
    assert.match(
      JSON.stringify(payload.blocks),
      /🔴 \*desktop-renderer\*.*initial JS 32\.00 MB \(\+23\.1 %\)/,
    );
  });

  it("says which side has no data when a build failed", () => {
    const payload = slackPayloadOf(context({}), "C05FKJ7DFAP");
    assert.equal(
      payload.text,
      "❌ Bundle size report failed: no Rsdoctor data for the current commit",
    );
  });
});

describe("markdownOf", () => {
  it("names an explicit baseline by its ref instead of its age", () => {
    const sizes = { "desktop-renderer": { total: 88 * MB, gzip: 17 * MB, initialJs: 26 * MB } };
    const markdown = markdownOf({ ...context(sizes), baselineFromDays: false });
    assert.match(markdown, /against `a{40}` \(`develop`\)\./);
    assert.doesNotMatch(markdown, /days earlier/);
  });

  it("lists every metric with its change", () => {
    const markdown = markdownOf(
      context({ "desktop-renderer": { total: 88.5 * MB, gzip: 17 * MB, initialJs: 26 * MB } }),
    );
    assert.match(markdown, /## 📦 Bundle sizes: within the growth limit/);
    assert.match(
      markdown,
      /\| 🟡 \| desktop-renderer \| total \| 88\.00 MB \| 88\.50 MB \| \(\+0\.6 %\) \|/,
    );
  });
});
