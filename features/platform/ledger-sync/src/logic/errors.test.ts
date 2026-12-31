import {
  KeyRingError,
  KeyRingMemberRemovedError,
  KeyRingNotAllowedError,
  KeyRingTreeNotFoundError,
} from "@features/platform-key-ring";
import { isLedgerSyncTreeGone, ledgerSyncErrorForDisplay } from "./errors";

function namedError(name: string, message: string): Error {
  const error = new Error(message);
  error.name = name;
  return error;
}

describe("ledgerSyncErrorForDisplay", () => {
  it("should show the original protocol error when the key ring error keeps one", () => {
    const cause = namedError("TrustchainEjected", "ejected");
    expect(ledgerSyncErrorForDisplay(new KeyRingMemberRemovedError("removed", { cause }))).toBe(
      cause,
    );
  });

  it("should name the error after the category translation when there is no cause", () => {
    const displayed = ledgerSyncErrorForDisplay(new KeyRingNotAllowedError("nope"));
    expect(displayed).toBeInstanceOf(Error);
    expect(displayed.message).toBe("nope");
    expect(displayed.name).not.toBe("KeyRingNotAllowedError");
  });

  it("should keep an error that is not a key ring error", () => {
    const error = new Error("boom");
    expect(ledgerSyncErrorForDisplay(error)).toBe(error);
  });
});

describe("isLedgerSyncTreeGone", () => {
  const POLICIES = ["reset", "ignore"] as const;
  const api4xx = namedError("LedgerAPI4xx", "No such trustchain 02ab");
  const clientNamed = namedError("TrustchainNotFound", "TrustchainNotFound");

  it.each(POLICIES)("should match a backend-reported missing key tree under %s", policy => {
    expect(isLedgerSyncTreeGone(api4xx, true, policy)).toBe(true);
    expect(
      isLedgerSyncTreeGone(
        new KeyRingTreeNotFoundError("No such trustchain 02ab", { cause: api4xx }),
        true,
        policy,
      ),
    ).toBe(true);
  });

  it.each([
    ["the client error", clientNamed],
    ["its mapped key ring error", new KeyRingTreeNotFoundError(undefined, { cause: clientNamed })],
    ["a key ring error with no cause", new KeyRingTreeNotFoundError("No such trustchain 02ab")],
  ])("should match %s only under reset", (_case, error) => {
    expect(isLedgerSyncTreeGone(error, true, "reset")).toBe(true);
    expect(isLedgerSyncTreeGone(error, true, "ignore")).toBe(false);
  });

  it.each(POLICIES)("should not match a missing key tree without one under %s", policy => {
    expect(isLedgerSyncTreeGone(api4xx, false, policy)).toBe(false);
  });

  it.each([
    ["another category", new KeyRingError("not-member", "Not a member of trustchain")],
    ["the message on an error of another name", new Error("No such trustchain")],
  ])("should not match %s", (_case, error) => {
    expect(isLedgerSyncTreeGone(error, true, "reset")).toBe(false);
  });
});
