import { toAppRestoreItems, type AppRestoreProgress } from "./appRestoreItems";

const waitingProgress: AppRestoreProgress = {
  opened: false,
  listed: false,
  installing: null,
  installQueue: null,
  skipped: [],
};

describe("toAppRestoreItems", () => {
  it("should keep every app waiting until the device lists them", () => {
    expect(toAppRestoreItems(["Bitcoin", "Ethereum"], [], waitingProgress)).toEqual([
      { name: "Bitcoin", state: "waiting" },
      { name: "Ethereum", state: "waiting" },
    ]);
  });

  it("should keep an app waiting when the apps are listed but the install queue is unknown", () => {
    const progress: AppRestoreProgress = { ...waitingProgress, listed: true, installQueue: null };

    expect(toAppRestoreItems(["Bitcoin"], [], progress)).toEqual([
      { name: "Bitcoin", state: "waiting" },
    ]);
  });

  it("should mark an app as done when the install queue is known to be empty", () => {
    const progress: AppRestoreProgress = { ...waitingProgress, listed: true, installQueue: [] };

    expect(toAppRestoreItems(["Bitcoin"], [], progress)).toEqual([
      { name: "Bitcoin", state: "done" },
    ]);
  });

  it("should mark the app being installed and the ones before it as done", () => {
    const progress: AppRestoreProgress = {
      ...waitingProgress,
      listed: true,
      installQueue: ["Ethereum", "Solana"],
      installing: "Ethereum",
    };

    expect(toAppRestoreItems(["Bitcoin", "Ethereum", "Solana"], [], progress)).toEqual([
      { name: "Bitcoin", state: "done" },
      { name: "Ethereum", state: "installing" },
      { name: "Solana", state: "waiting" },
    ]);
  });

  it("should mark an app the provider does not have as skipped", () => {
    const progress: AppRestoreProgress = {
      ...waitingProgress,
      listed: true,
      installQueue: [],
      skipped: [{ name: "Bitcoin", reason: "noSuchAppOnProvider" }],
    };

    expect(toAppRestoreItems(["Bitcoin"], [], progress)).toEqual([
      { name: "Bitcoin", state: "skipped" },
    ]);
  });

  it("should mark an app that is already installed as done", () => {
    const progress: AppRestoreProgress = {
      ...waitingProgress,
      listed: true,
      installQueue: ["Bitcoin"],
      skipped: [{ name: "Bitcoin", reason: "alreadyInstalled" }],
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
    const progress: AppRestoreProgress = { ...waitingProgress, opened: true, listed: true };

    expect(toAppRestoreItems(["Bitcoin", "Ethereum"], ["Ethereum"], progress)).toEqual([
      { name: "Bitcoin", state: "done" },
      { name: "Ethereum", state: "skipped" },
    ]);
  });
});
