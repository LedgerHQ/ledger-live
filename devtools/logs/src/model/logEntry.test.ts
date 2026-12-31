import {
  extraDataOf,
  formatData,
  formatLogsFile,
  toLogEntry,
  withReadableErrors,
} from "./logEntry";
import { parseLogs } from "./parseLogs";

describe("toLogEntry", () => {
  it("reads the date of a mobile log, exported or live", () => {
    const date = new Date("2026-01-02T10:00:00.000Z");
    expect(toLogEntry({ date }, 0).time).toBe("2026-01-02T10:00:00.000Z");
    expect(toLogEntry({ date: date.toISOString() }, 0).time).toBe("2026-01-02T10:00:00.000Z");
    expect(toLogEntry({ date: new Date("nope") }, 0).time).toBe("");
  });

  it("shows a message that is not text", () => {
    expect(toLogEntry({ message: { a: 1 } }, 0).message).toBe('{\n  "a": 1\n}');
    expect(toLogEntry({ message: 5 }, 0).message).toBe("5");
    expect(toLogEntry({ message: false }, 0).message).toBe("false");
    expect(toLogEntry({ message: 10n }, 0).message).toBe("10");
    expect(toLogEntry({ message: null }, 0).message).toBe("");
  });
});

describe("extraDataOf", () => {
  it("leaves out what the columns show", () => {
    expect(extraDataOf(toLogEntry({ type: "a", message: "b", data: 1 }, 0))).toEqual({ data: 1 });
    expect(extraDataOf(toLogEntry({ type: "a", message: "b", level: "info" }, 0))).toBeUndefined();
  });
});

describe("withReadableErrors", () => {
  it("shows the message, stack and cause of nested errors, and leaves the rest", () => {
    const error = new Error("broken", { cause: new TypeError("why") });
    const date = new Date(0);
    expect(withReadableErrors({ error, list: [error], date })).toMatchObject({
      error: {
        name: "Error",
        message: "broken",
        stack: expect.stringContaining("broken"),
        cause: { name: "TypeError", message: "why" },
      },
      list: [{ message: "broken" }],
      date,
    });
  });

  it("survives cycles and data that throws when read", () => {
    const cyclic: Record<string, unknown> = {};
    cyclic.self = cyclic;
    const unreadable = {
      get secret() {
        throw new Error("no");
      },
    };
    expect(withReadableErrors(cyclic)).toHaveProperty("self.self");
    expect(withReadableErrors(unreadable)).toBe(unreadable);
  });
});

describe("formatData", () => {
  it("survives cycles, bigints and errors", () => {
    const data: Record<string, unknown> = { amount: 10n, error: new Error("broken") };
    data.self = data;
    const text = formatData(data);
    expect(text).toContain('"amount": "10"');
    expect(text).toContain('"message": "broken"');
    expect(text).toContain("[Already shown]");
  });

  it("survives data that throws when read", () => {
    const data = {
      get secret() {
        throw new Error("no");
      },
    };
    expect(formatData(data)).toBe("[Unreadable data]");
  });
});

describe("formatLogsFile", () => {
  it("writes a file that can be imported again, whatever the logs hold", () => {
    const shared = { id: "shared" };
    const cyclic: Record<string, unknown> = { type: "cyclic", message: "two" };
    cyclic.self = cyclic;
    const unreadable = {
      type: "unreadable",
      message: "three",
      get data() {
        throw new Error("no");
      },
    };
    const logs = [
      { type: "bigint", message: "one", amount: 10n, shared },
      cyclic,
      unreadable,
      { type: "plain", message: "four", shared },
    ];

    const read = parseLogs(formatLogsFile(logs.map((log, index) => toLogEntry(log, index))));

    expect(read.map(({ message }) => message)).toEqual(["one", "two", "three", "four"]);
    expect(read[0].raw).toMatchObject({ amount: "10", shared });
    expect(read[3].raw).toMatchObject({ shared });
  });

  it("writes an empty list", () => {
    expect(parseLogs(formatLogsFile([]))).toEqual([]);
  });
});
