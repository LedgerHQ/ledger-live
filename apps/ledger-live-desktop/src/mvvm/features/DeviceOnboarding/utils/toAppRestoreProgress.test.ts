import { SkipReason } from "@ledgerhq/live-common/apps/types";
import { toAppRestoreProgress } from "./toAppRestoreProgress";

describe("toAppRestoreProgress", () => {
  it("should map the skip reasons of the action to the shared reasons", () => {
    const progress = toAppRestoreProgress({
      opened: false,
      listedApps: true,
      currentAppOp: { type: "install", name: "Ethereum" },
      installQueue: ["Ethereum"],
      skippedAppOps: [
        {
          appOp: { type: "install", name: "Bitcoin" },
          reason: SkipReason.NoSuchAppOnProvider,
        },
        {
          appOp: { type: "install", name: "Solana" },
          reason: SkipReason.AppAlreadyInstalled,
        },
      ],
    });

    expect(progress).toEqual({
      opened: false,
      listed: true,
      installing: "Ethereum",
      installQueue: ["Ethereum"],
      skipped: [
        { name: "Bitcoin", reason: "noSuchAppOnProvider" },
        { name: "Solana", reason: "alreadyInstalled" },
      ],
    });
  });

  it("should keep the queue unknown and apps unlisted when no progress has arrived", () => {
    const progress = toAppRestoreProgress({
      opened: false,
      skippedAppOps: [],
    });

    expect(progress.installQueue).toBeNull();
    expect(progress.listed).toBe(false);
    expect(progress.installing).toBeNull();
  });
});
