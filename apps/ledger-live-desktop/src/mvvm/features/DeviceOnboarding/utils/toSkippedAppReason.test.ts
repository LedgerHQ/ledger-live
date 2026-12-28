import { SkipReason } from "@ledgerhq/live-common/apps/types";
import { toSkippedAppReason } from "./toSkippedAppReason";

describe("toSkippedAppReason", () => {
  it("should map the skip reasons the restore shows", () => {
    expect(toSkippedAppReason(SkipReason.NoSuchAppOnProvider)).toBe("noSuchAppOnProvider");
    expect(toSkippedAppReason(SkipReason.AppAlreadyInstalled)).toBe("alreadyInstalled");
    expect(toSkippedAppReason(SkipReason.NotEnoughSpace)).toBe("notEnoughSpace");
  });

  it("should map the other skip reasons to null", () => {
    expect(toSkippedAppReason(999 as SkipReason)).toBeNull();
  });
});
