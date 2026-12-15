import { resolveBorrowSession, type BorrowSession } from "@features/platform-borrow";

export type BorrowAppSession = BorrowSession & Readonly<{ returnTo: string }>;

function readReturnTo(state: unknown): string | undefined {
  if (state === null || typeof state !== "object" || !("returnTo" in state)) return undefined;
  const { returnTo } = state;
  return typeof returnTo === "string" && returnTo !== "" ? returnTo : undefined;
}

/** A new session keeps the previous returnTo unless the state brings one. */
export function nextBorrowAppSession(
  current: BorrowAppSession | undefined,
  state: unknown,
): BorrowAppSession {
  const session = resolveBorrowSession(current, state);
  if (current && session === current) return current;
  return { ...session, returnTo: readReturnTo(state) ?? current?.returnTo ?? "/" };
}
