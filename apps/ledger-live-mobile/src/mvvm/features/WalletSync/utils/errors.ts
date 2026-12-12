import { classifyKeyRingError } from "@features/platform-key-ring";

const NO_TRUSTCHAIN_MESSAGE = "No such trustchain";

export const isNoTrustchainError = (error: Error) => error.message.includes(NO_TRUSTCHAIN_MESSAGE);

/** The backend refused a request because this instance is no longer a member of the key tree. */
export const isUnauthorizedMemberError = (error: Error) =>
  classifyKeyRingError(error) === "not-member";

/** The protocol reported the key tree as gone, whether the client wrapped the error or not. */
export const isTreeNotFoundError = (error: Error) =>
  classifyKeyRingError(error) === "tree-not-found";
