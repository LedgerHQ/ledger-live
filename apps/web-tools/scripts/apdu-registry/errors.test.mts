import { WorkspaceRootNotFoundError } from "./errors.mts";

describe("WorkspaceRootNotFoundError", () => {
  it("should name the error and the directory it started from", () => {
    const error = new WorkspaceRootNotFoundError("/somewhere");
    expect(error.name).toBe("WorkspaceRootNotFoundError");
    expect(error.message).toContain("/somewhere");
    expect(error).toBeInstanceOf(Error);
  });
});
