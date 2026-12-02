import { PseudonymCollisionError } from "./errors";

describe("PseudonymCollisionError", () => {
  it("should carry a stable name and a message without any value", () => {
    const error = new PseudonymCollisionError();
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe("PseudonymCollisionError");
    expect(error.message).toBe("Two different values received the same pseudonym");
  });
});
