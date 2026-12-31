import { MAX_LOG_CHARS } from "./limits";
import { serializeLog } from "./serializeLog";

const roundTrip = (log: unknown) => JSON.parse(serializeLog(log));

describe("serializeLog", () => {
  it("should keep a plain log as it is", () => {
    const log = { type: "network", level: "info", data: { status: 200, list: [1, null] } };
    expect(roundTrip(log)).toEqual(log);
  });

  it("should mark circular references, and only them", () => {
    const shared = { a: 1 };
    const data: Record<string, unknown> = { first: shared, second: shared };
    data.self = data;
    expect(roundTrip({ data })).toEqual({
      data: { first: { a: 1 }, second: { a: 1 }, self: "[Circular]" },
    });
  });

  it("should write bytes as hex, as the exported files do", () => {
    expect(roundTrip({ data: new Uint8Array([224, 1]) })).toEqual({
      data: { hex: "0xe001", readableHex: "e0 01", value: "224,1" },
    });
  });

  it("should write a BigInt as its digits", () => {
    expect(roundTrip({ data: 12345678901234567890n })).toEqual({ data: "12345678901234567890" });
  });

  it("should keep what identifies an Error, through a circular cause", () => {
    const error = Object.assign(new TypeError("boom"), { code: 42 });
    error.cause = { error };
    expect(roundTrip({ error })).toEqual({
      error: {
        name: "TypeError",
        message: "boom",
        stack: expect.stringContaining("boom"),
        code: 42,
        cause: { error: "[Circular]" },
      },
    });
  });

  it("should shorten the long values of an oversized log, and keep the others", () => {
    const catalog = Object.fromEntries(
      Array.from({ length: 500 }, (_, i) => [
        `app ${i}`,
        { name: `app ${i}`, hash: "f".repeat(200) },
      ]),
    );
    const installed = Array.from({ length: 60 }, (_, i) => ({
      name: `app ${i}`,
      version: "1.0.0",
    }));
    const result = {
      appByName: catalog,
      appsListNames: Object.keys(catalog),
      installed,
      deviceModelId: "stax",
      firmware: { version: "1.5.0" },
    };
    const text = serializeLog({
      type: "actions-manager-event",
      date: new Date(0),
      message: "result",
      data: { type: "result", result, bytes: new Uint8Array(MAX_LOG_CHARS) },
      error: new Error("x".repeat(MAX_LOG_CHARS)),
    });

    expect(text.length).toBeLessThan(MAX_LOG_CHARS);
    const log = JSON.parse(text);
    expect(log).toMatchObject({
      type: "actions-manager-event",
      date: "1970-01-01T00:00:00.000Z",
      message: "result",
      data: {
        result: {
          appByName: "[Truncated: 500 entries]",
          installed,
          deviceModelId: "stax",
          firmware: { version: "1.5.0" },
        },
      },
      error: { name: "Error", message: expect.stringMatching(/^x+\[Truncated\]$/) },
      devtools: expect.stringContaining("Truncated"),
    });
    expect(log.data.result.appsListNames.at(-1)).toBe("[Truncated: 300 more]");
  });

  it("should reduce to its headline a log that stays oversized", () => {
    const data = Array.from({ length: 200 }, () => ({ text: "x".repeat(900) }));
    expect(roundTrip({ type: "network", message: "GET /accounts", data })).toEqual({
      type: "network",
      message: "GET /accounts",
      devtools: expect.stringContaining("Truncated"),
    });
  });

  it("should give up early on objects that all link to each other", () => {
    const reads = jest.fn();
    const nodes: Record<string, unknown>[] = Array.from({ length: 14 }, () => ({
      get read() {
        reads();
        return 1;
      },
    }));
    nodes.forEach(node => nodes.forEach((other, i) => (node[`link${i}`] = other)));

    expect(roundTrip({ type: "linked", data: nodes[0] })).toMatchObject({ type: "linked" });
    expect(reads.mock.calls.length).toBeLessThan(MAX_LOG_CHARS * 2);
  });

  it("should bound every field of the headline", () => {
    const long = "\u0000".repeat(MAX_LOG_CHARS);
    const log = {
      type: long,
      level: long,
      pname: long,
      timestamp: long,
      date: long,
      message: long,
    };
    expect(serializeLog(log).length).toBeLessThan(MAX_LOG_CHARS);
  });

  it("should keep the headline of an oversized log with an invalid date", () => {
    const log = { type: "a", date: new Date(NaN), data: "x".repeat(MAX_LOG_CHARS) };
    expect(roundTrip(log)).toMatchObject({
      type: "a",
      devtools: expect.stringContaining("Truncated"),
    });
  });

  it("should survive a log whose message throws when read", () => {
    const log = {
      get message() {
        throw new Error("no");
      },
    };
    expect(roundTrip(log)).toEqual({ message: "", devtools: "This log could not be read" });
  });

  it("should survive a log that throws when read", () => {
    const data = {
      toJSON() {
        throw new Error("no");
      },
    };
    expect(roundTrip({ type: "action", message: "hi", data })).toEqual({
      type: "action",
      message: "hi",
      devtools: "This log could not be serialized",
    });
  });
});
