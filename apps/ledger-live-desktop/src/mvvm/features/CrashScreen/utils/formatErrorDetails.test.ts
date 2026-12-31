import { formatErrorDetails } from "./formatErrorDetails";

describe("formatErrorDetails", () => {
  it("should list the message and the stack when the error has a stack", () => {
    const error = new Error("boom");
    error.stack = "Error: boom\n    at render";

    expect(formatErrorDetails(error)).toBe("boom\nError: boom\n    at render");
  });

  it("should list the name and say the stack is missing when the error has no stack", () => {
    const error = new Error("boom");
    error.name = "CustomError";
    error.stack = undefined;

    expect(formatErrorDetails(error)).toBe("boom\nCustomError\nno call stack available :(");
  });

  it("should return a placeholder when there is no error", () => {
    expect(formatErrorDetails(undefined)).toBe("bad error");
  });
});
