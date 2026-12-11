import { createImportBackoff } from "../importBackoff";

describe("createImportBackoff", () => {
  it("waits longer after each failure and forgets a success", () => {
    let time = 0;
    const backoff = createImportBackoff(() => time);
    expect(backoff.isDue("a")).toBe(true);
    backoff.failed("a");
    time = 29_000;
    expect(backoff.isDue("a")).toBe(false);
    time = 31_000;
    expect(backoff.isDue("a")).toBe(true);
    backoff.failed("a");
    time = 31_000 + 38_000;
    expect(backoff.isDue("a")).toBe(false);
    backoff.succeeded("a");
    expect(backoff.isDue("a")).toBe(true);
  });
});
