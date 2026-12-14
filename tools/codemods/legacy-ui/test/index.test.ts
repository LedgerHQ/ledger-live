import { describe, expect, it } from "@jest/globals";
import * as entry from "../src/index.ts";

describe("package entry", () => {
  it("exposes only transform", () => {
    expect(Object.keys(entry)).toEqual(["transform"]);
  });
});
