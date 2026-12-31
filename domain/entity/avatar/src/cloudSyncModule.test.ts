import { describeCloudSyncModuleContract } from "@shared/cloud-sync-module/moduleRequirements";
import { avatarSyncModule } from "./cloudSyncModule";
import { mockAvatar } from "./schema.mock";

describeCloudSyncModuleContract("avatarSyncModule contract", avatarSyncModule, {
  emptyLocalState: null,
  nonEmptyLocalState: mockAvatar(),
  matchingDistantState: { icon: "beer", color: "yellow" },
});

describe("avatarSyncModule.schema", () => {
  it("accepts a full avatar", () => {
    expect(avatarSyncModule.schema.parse({ icon: "beer", color: "yellow" })).toEqual({
      icon: "beer",
      color: "yellow",
    });
  });

  it.each([
    ["an empty object", {}],
    ["an icon alone", { icon: "beer" }],
    ["a colour alone", { color: "yellow" }],
  ])("accepts %s", (_name, value) => {
    expect(avatarSyncModule.schema.parse(value)).toEqual(value);
  });

  it("keeps ids this version does not know", () => {
    expect(avatarSyncModule.schema.parse({ icon: "robot", color: "pink" })).toEqual({
      icon: "robot",
      color: "pink",
    });
  });

  it.each([
    ["a non-string icon", { icon: 1 }],
    ["a non-string colour", { color: false }],
    ["a payload that is not an object", "beer"],
  ])("rejects %s", (_name, value) => {
    expect(avatarSyncModule.schema.safeParse(value).success).toBe(false);
  });
});

describe("avatarSyncModule.diffLocalToDistant", () => {
  it("has no changes while the user never chose an avatar and nothing is synced", () => {
    expect(avatarSyncModule.diffLocalToDistant(null, null).hasChanges).toBe(false);
  });

  it("never pushes over the avatar of another instance while the user never chose one", () => {
    const latest = { icon: "dog", color: "blue" };

    const result = avatarSyncModule.diffLocalToDistant(null, latest);

    expect(result).toEqual({ hasChanges: false, nextState: latest });
  });

  it("pushes a chosen avatar when there is no distant state", () => {
    const result = avatarSyncModule.diffLocalToDistant(
      mockAvatar({ icon: "dog", color: "blue" }),
      null,
    );

    expect(result).toEqual({ hasChanges: true, nextState: { icon: "dog", color: "blue" } });
  });

  it("pushes the default avatar when the user chose it explicitly", () => {
    const result = avatarSyncModule.diffLocalToDistant(
      mockAvatar({ icon: "user", color: "black" }),
      null,
    );

    expect(result.hasChanges).toBe(true);
  });

  it("has no changes when local matches distant", () => {
    const result = avatarSyncModule.diffLocalToDistant(mockAvatar({ icon: "dog", color: "blue" }), {
      icon: "dog",
      color: "blue",
    });

    expect(result.hasChanges).toBe(false);
  });

  it("pushes the default avatar chosen explicitly over a distant payload without fields", () => {
    const defaultChoice = mockAvatar({ icon: "user", color: "black" });

    const result = avatarSyncModule.diffLocalToDistant(defaultChoice, {});

    expect(result).toEqual({ hasChanges: true, nextState: { icon: "user", color: "black" } });
  });

  it("pushes a new colour", () => {
    const result = avatarSyncModule.diffLocalToDistant(
      mockAvatar({ icon: "dog", color: "green" }),
      { icon: "dog", color: "blue" },
    );

    expect(result).toEqual({ hasChanges: true, nextState: { icon: "dog", color: "green" } });
  });

  it("keeps the fields written by a newer version", () => {
    const latest = { icon: "dog", color: "blue", frame: "gold" };

    const result = avatarSyncModule.diffLocalToDistant(
      mockAvatar({ icon: "frog", color: "blue" }),
      latest,
    );

    expect(result.nextState).toEqual({ icon: "frog", color: "blue", frame: "gold" });
  });
});

describe("avatarSyncModule.resolveIncrementalUpdate", () => {
  const local = mockAvatar({ icon: "dog", color: "blue" });

  it("has no changes without an incoming state", async () => {
    expect(await avatarSyncModule.resolveIncrementalUpdate(local, null, null)).toEqual({
      hasChanges: false,
    });
  });

  it("has no changes when incoming is the latest reference", async () => {
    const latest = { icon: "frog", color: "green" };

    expect(await avatarSyncModule.resolveIncrementalUpdate(local, latest, latest)).toEqual({
      hasChanges: false,
    });
  });

  it("keeps a pending local choice when the pulled avatar is unchanged remotely", async () => {
    const pending = mockAvatar({ icon: "frog", color: "green" });

    const result = await avatarSyncModule.resolveIncrementalUpdate(
      pending,
      { icon: "dog", color: "blue" },
      { icon: "dog", color: "blue" },
    );

    expect(result).toEqual({ hasChanges: false });
  });

  it("adopts an explicit default avatar of another instance over a distant state without fields", async () => {
    const pending = mockAvatar({ icon: "frog", color: "green" });

    const result = await avatarSyncModule.resolveIncrementalUpdate(
      pending,
      {},
      { icon: "user", color: "black" },
    );

    expect(result).toEqual({ hasChanges: true, update: { icon: "user", color: "black" } });
  });

  it("has no changes when incoming has the same content as local", async () => {
    const result = await avatarSyncModule.resolveIncrementalUpdate(
      local,
      { icon: "frog", color: "green" },
      { icon: "dog", color: "blue" },
    );

    expect(result).toEqual({ hasChanges: false });
  });

  it("updates local with the incoming avatar", async () => {
    const result = await avatarSyncModule.resolveIncrementalUpdate(local, null, {
      icon: "frog",
      color: "green",
    });

    expect(result).toEqual({ hasChanges: true, update: { icon: "frog", color: "green" } });
  });

  it("keeps an id this version does not know", async () => {
    const result = await avatarSyncModule.resolveIncrementalUpdate(local, null, {
      icon: "robot",
      color: "green",
    });

    expect(result).toEqual({ hasChanges: true, update: { icon: "robot", color: "green" } });
  });

  it("keeps the avatar the user chose when the distant state has none", async () => {
    expect(await avatarSyncModule.resolveIncrementalUpdate(local, {}, {})).toEqual({
      hasChanges: false,
    });
  });

  it("adopts the avatar of another instance on a device that never chose one, without a new version", async () => {
    const latest = { icon: "dog", color: "blue" };

    const result = await avatarSyncModule.resolveIncrementalUpdate(null, latest, latest);

    expect(result).toEqual({ hasChanges: true, update: { icon: "dog", color: "blue" } });
  });

  it("stays unset when nothing was ever chosen anywhere", async () => {
    expect(await avatarSyncModule.resolveIncrementalUpdate(null, {}, {})).toEqual({
      hasChanges: false,
    });
  });
});

describe("avatarSyncModule after an upgrade", () => {
  it("adopts the avatar chosen elsewhere, then has nothing left to push", async () => {
    const distant = { icon: "dog", color: "blue" };

    const pushed = avatarSyncModule.diffLocalToDistant(null, distant);
    const resolved = await avatarSyncModule.resolveIncrementalUpdate(null, distant, distant);
    const adopted = resolved.hasChanges
      ? avatarSyncModule.applyUpdate(null, resolved.update)
      : null;

    expect(pushed.hasChanges).toBe(false);
    expect(adopted).toEqual(distant);
    expect(avatarSyncModule.diffLocalToDistant(adopted, distant).hasChanges).toBe(false);
  });
});

describe("avatarSyncModule.applyUpdate", () => {
  it("returns the update without touching local data", () => {
    const local = Object.freeze(mockAvatar({ icon: "dog", color: "blue" }));

    expect(
      avatarSyncModule.applyUpdate(local, mockAvatar({ icon: "frog", color: "green" })),
    ).toEqual({
      icon: "frog",
      color: "green",
    });
  });
});
