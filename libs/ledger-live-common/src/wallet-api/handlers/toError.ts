const UNSTRINGIFIABLE_ERROR_MESSAGE = "Unknown error";

export function toError(error: unknown): Error {
  if (error instanceof Error) return error;
  try {
    return new Error(String(error));
  } catch {
    return new Error(UNSTRINGIFIABLE_ERROR_MESSAGE);
  }
}
