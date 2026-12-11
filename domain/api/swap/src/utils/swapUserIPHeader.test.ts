import { describe, expect, it } from "@jest/globals";
import { swapUserIPHeader } from "./swapUserIPHeader";

describe("swapUserIPHeader", () => {
  it.each([undefined, ""])("returns undefined when the user IP is %p", userIP => {
    expect(swapUserIPHeader(userIP)).toBeUndefined();
  });

  it("returns the X-Forwarded-For header when the user IP is set", () => {
    expect(swapUserIPHeader("1.2.3.4")).toEqual({ "X-Forwarded-For": "1.2.3.4" });
  });
});
