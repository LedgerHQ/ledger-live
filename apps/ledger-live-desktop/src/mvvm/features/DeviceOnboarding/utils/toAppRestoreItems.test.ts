import { SkipReason } from "@ledgerhq/live-common/apps/types";
import type { AppState } from "@ledgerhq/live-common/hw/actions/app";
import { toAppRestoreItems } from "./toAppRestoreItems";

type Progress = Parameters<typeof toAppRestoreItems>[2];

const waitingProgress: Progress = {
  opened: false,
  listedApps: false,
  currentAppOp: undefined,
  skippedAppOps: [],
  installQueue: undefined,
};

function appOp(name: string) {
  return { type: "install", name } as unknown as NonNullable<AppState["currentAppOp"]>;
}

describe("toAppRestoreItems", () => {
  it("should keep every app waiting until the device lists them", () => {
    expect(toAppRestoreItems(["Bitcoin", "Ethereum"], [], waitingProgress)).toEqual([
      { name: "Bitcoin", state: "waiting" },
      { name: "Ethereum", state: "waiting" },
    ]);
  });

  it("should keep an app waiting when the apps are listed but the install queue is unknown", () => {
    const progress: Progress = { ...waitingProgress, listedApps: true, installQueue: undefined };

    expect(toAppRestoreItems(["Bitcoin"], [], progress)).toEqual([
      { name: "Bitcoin", state: "waiting" },
    ]);
  });

  it("should mark the app being installed and the ones before it as done", () => {
    const progress: Progress = {
      ...waitingProgress,
      listedApps: true,
      installQueue: ["Ethereum", "Solana"],
      currentAppOp: appOp("Ethereum"),
    };

    expect(toAppRestoreItems(["Bitcoin", "Ethereum", "Solana"], [], progress)).toEqual([
      { name: "Bitcoin", state: "done" },
      { name: "Ethereum", state: "installing" },
      { name: "Solana", state: "waiting" },
    ]);
  });

  it("should mark an app the provider does not have as skipped", () => {
    const progress: Progress = {
      ...waitingProgress,
      listedApps: true,
      installQueue: [],
      skippedAppOps: [{ appOp: appOp("Bitcoin"), reason: SkipReason.NoSuchAppOnProvider }],
    };

    expect(toAppRestoreItems(["Bitcoin"], [], progress)).toEqual([
      { name: "Bitcoin", state: "skipped" },
    ]);
  });

  it("should mark an app that is already installed as done", () => {
    const progress: Progress = {
      ...waitingProgress,
      listedApps: true,
      installQueue: ["Bitcoin"],
      skippedAppOps: [{ appOp: appOp("Bitcoin"), reason: SkipReason.AppAlreadyInstalled }],
    };

    expect(toAppRestoreItems(["Bitcoin"], [], progress)).toEqual([
      { name: "Bitcoin", state: "done" },
    ]);
  });

  it("should mark an app that failed to install as skipped", () => {
    expect(toAppRestoreItems(["Bitcoin"], ["Bitcoin"], waitingProgress)).toEqual([
      { name: "Bitcoin", state: "skipped" },
    ]);
  });

  it("should mark every other app as done once the device is ready", () => {
    const progress: Progress = { ...waitingProgress, opened: true, listedApps: true };

    expect(toAppRestoreItems(["Bitcoin", "Ethereum"], ["Ethereum"], progress)).toEqual([
      { name: "Bitcoin", state: "done" },
      { name: "Ethereum", state: "skipped" },
    ]);
  });
});
