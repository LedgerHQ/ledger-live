export class PseudonymCollisionError extends Error {
  override name = "PseudonymCollisionError";
  constructor() {
    super("Two different values received the same pseudonym");
  }
}
