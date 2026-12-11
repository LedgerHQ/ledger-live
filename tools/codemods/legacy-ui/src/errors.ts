export class OverlappingEditsError extends Error {
  override name = "OverlappingEditsError";
  readonly code = "OVERLAPPING_EDITS";
  readonly offset: number;
  constructor(offset: number) {
    super(`Overlapping edits at offset ${offset}`);
    this.offset = offset;
  }
}
