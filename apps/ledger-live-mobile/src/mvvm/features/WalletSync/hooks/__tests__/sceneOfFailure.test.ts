import type { KeyRingFailureReason } from "@features/platform-key-ring";
import { SceneKind, type DrawerProps } from "../useFollowInstructionDrawer";
import { sceneOfFailure } from "../sceneOfFailure";

describe("sceneOfFailure", () => {
  const error = new Error("failure");

  it.each<[KeyRingFailureReason, DrawerProps["scene"]]>([
    ["already-member", { kind: SceneKind.AlreadySecuredSameSeed }],
    ["member-of-other-tree", { kind: SceneKind.AlreadySecuredOtherSeed }],
    ["no-tree-for-seed", { kind: SceneKind.UnbackedError }],
    ["not-allowed", { kind: SceneKind.KeyError }],
    ["device-unsupported", { kind: SceneKind.GenericError, error }],
    ["unknown", { kind: SceneKind.GenericError, error }],
  ])("should show the %s failure on its scene", (reason, scene) => {
    expect(sceneOfFailure(reason, error)).toEqual(scene);
  });
});
