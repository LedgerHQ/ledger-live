import { getFirebaseProjectAppearance } from "./firebaseProjectAppearance";

describe("getFirebaseProjectAppearance", () => {
  it.each([
    ["ledger-live-production", "success"],
    ["ledger-live-staging", "warning"],
    ["ledger-live-development", "accent-subtle"],
    ["something-else", "gray"],
  ])("%s -> %s", (project, appearance) => {
    expect(getFirebaseProjectAppearance(project)).toBe(appearance);
  });
});
