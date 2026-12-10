import { toAppRestoreProgress } from "./appRestoreProgress";

describe("toAppRestoreProgress", () => {
  it("should map the action state to the restore progress and keep the skipped reasons shown", () => {
    const progress = toAppRestoreProgress({
      opened: false,
      listedApps: true,
      currentAppOp: { name: "Ethereum" },
      installQueue: ["Ethereum"],
      skippedAppOps: [
        { appOp: { name: "Bitcoin" }, reason: "noSuchAppOnProvider" },
        { appOp: { name: "Solana" }, reason: "alreadyInstalled" },
        { appOp: { name: "Tezos" }, reason: null },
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
