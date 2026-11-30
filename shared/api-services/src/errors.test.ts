import { classifyQueryError, isFetchBaseQueryError } from "./errors";

describe("isFetchBaseQueryError", () => {
  it.each([
    { status: "FETCH_ERROR", error: "Failed to fetch" },
    { status: "TIMEOUT_ERROR", error: "Timed out" },
    { status: "PARSING_ERROR", originalStatus: 200, data: "<html>", error: "Unexpected token" },
    { status: "CUSTOM_ERROR", error: "All DADA chunks failed" },
    { status: 500, data: {} },
  ])("accepts %o", error => {
    expect(isFetchBaseQueryError(error)).toBe(true);
  });

  it.each([null, undefined, "error", 123, { message: "boom" }, { status: "NOT_AN_RTK_STATUS" }])(
    "rejects %p",
    value => {
      expect(isFetchBaseQueryError(value)).toBe(false);
    },
  );
});

describe("classifyQueryError", () => {
  it("returns undefined when there is no error", () => {
    expect(classifyQueryError(undefined)).toBeUndefined();
  });

  it.each(["FETCH_ERROR", "TIMEOUT_ERROR"] as const)("classifies %s as a network error", status => {
    expect(classifyQueryError({ status, error: "offline" })).toEqual({ kind: "network", status });
  });

  it.each([400, 404, 500, 503])("classifies HTTP %i as an http error", status => {
    expect(classifyQueryError({ status, data: {} })).toEqual({ kind: "http", status });
  });

  it("classifies a parsing error with the response's original status", () => {
    expect(
      classifyQueryError({
        status: "PARSING_ERROR",
        originalStatus: 200,
        data: "<html>",
        error: "Unexpected token",
      }),
    ).toEqual({ kind: "parsing", originalStatus: 200 });
  });

  it("classifies a custom error as unknown", () => {
    expect(classifyQueryError({ status: "CUSTOM_ERROR", error: "All DADA chunks failed" })).toEqual(
      { kind: "unknown" },
    );
  });

  it("classifies a serialized error, thrown by a queryFn, as unknown", () => {
    expect(classifyQueryError({ name: "Error", message: "boom" })).toEqual({ kind: "unknown" });
  });
});
