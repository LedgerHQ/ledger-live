import { describe, expect, it } from "bun:test";
import { normalizeNegatedFlags, splitArgv } from "./invocation-argv";

describe("splitArgv", () => {
  it("splits at the first separator and keeps later ones", () => {
    expect(splitArgv(["ring", "--a", "--", "cmd", "-h", "--", "x"])).toEqual({
      own: ["ring", "--a"],
      passthrough: ["cmd", "-h", "--", "x"],
    });
  });

  it("tells a missing separator from one with nothing after it", () => {
    expect(splitArgv(["ring"])).toEqual({ own: ["ring"], passthrough: undefined });
    expect(splitArgv(["ring", "--"])).toEqual({ own: ["ring"], passthrough: [] });
  });
});

describe("normalizeNegatedFlags", () => {
  it("rewrites --no-x before the separator only, however often it runs", () => {
    const once = normalizeNegatedFlags(["send", "--no-wait", "--", "cmd", "--no-color"]);

    expect(once).toEqual(["send", "--wait=false", "--", "cmd", "--no-color"]);
    expect(normalizeNegatedFlags(once)).toEqual(once);
  });

  it("rewrites every --no-x without a separator", () => {
    expect(normalizeNegatedFlags(["--no-a", "b", "--no-c"])).toEqual([
      "--a=false",
      "b",
      "--c=false",
    ]);
  });
});
