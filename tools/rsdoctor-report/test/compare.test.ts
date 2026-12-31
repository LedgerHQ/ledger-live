import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { compare, statusOf } from "../src/compare.ts";

const MB = 1_000_000;

describe("statusOf", () => {
  it("counts a change under 0.1 % of a large bundle as flat", () => {
    assert.equal(statusOf(100 * MB, 100 * MB + 90_000, 7), "flat");
  });

  it("counts a change under 10 KB of a small bundle as flat", () => {
    assert.equal(statusOf(40_000, 49_000, 7), "flat");
  });

  it("lets a large bundle grow 1 % in a week", () => {
    assert.equal(statusOf(100 * MB, 101 * MB, 7), "grew");
    assert.equal(statusOf(100 * MB, 101 * MB + 1, 7), "over");
  });

  it("lets a small bundle grow 50 KB in a week", () => {
    assert.equal(statusOf(2 * MB, 2 * MB + 50_000, 7), "grew");
    assert.equal(statusOf(2 * MB, 2 * MB + 50_001, 7), "over");
  });

  it("scales the allowance to the compared window", () => {
    assert.equal(statusOf(100 * MB, 104 * MB, 30), "grew");
    assert.equal(statusOf(100 * MB, 104 * MB, 7), "over");
  });

  it("reports a drop past the noise floor as shrank", () => {
    assert.equal(statusOf(100 * MB, 99 * MB, 7), "shrank");
  });
});

describe("compare", () => {
  it("rates every metric of every bundle on either side", () => {
    const rows = compare(
      { "desktop-main": { total: 4 * MB, gzip: MB, initialJs: 2 * MB } },
      { mobile: { total: 250 * MB, gzip: 18 * MB, initialJs: 72 * MB } },
      7,
    );
    assert.deepEqual(
      rows.map(row => `${row.bundle}.${row.metric}=${row.status}`),
      [
        "desktop-main.total=gone",
        "desktop-main.gzip=gone",
        "desktop-main.initialJs=gone",
        "mobile.total=new",
        "mobile.gzip=new",
        "mobile.initialJs=new",
      ],
    );
  });
});
