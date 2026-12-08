export class TargetSessionNotFoundError extends Error {
  override name = "TargetSessionNotFoundError";
  constructor(readonly targetSessionId: string) {
    super(`The target device session ${targetSessionId} is no longer connected`);
  }
}

export class TargetSessionModelNotAcceptedError extends Error {
  override name = "TargetSessionModelNotAcceptedError";
  constructor(readonly targetSessionId: string) {
    super(`The target device session ${targetSessionId} is a model this run does not accept`);
  }
}
