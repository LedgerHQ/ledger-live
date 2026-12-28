import { initialAvatarState } from "./schema";
import { mockAvatar } from "./schema.mock";
import { mockAvatarSliceState } from "./slice.mock";
import avatarReducer, { avatarSlice, selectAvatar, selectResolvedAvatar, setAvatar } from "./slice";

describe("avatarSlice", () => {
  it("starts with no avatar chosen", () => {
    expect(avatarReducer(undefined, { type: "@@INIT" })).toBeNull();
    expect(initialAvatarState).toBeNull();
  });

  it("replaces the avatar", () => {
    const state = avatarReducer(null, setAvatar(mockAvatar({ icon: "dog", color: "blue" })));

    expect(selectAvatar({ avatar: state })).toEqual({ icon: "dog", color: "blue" });
  });

  it("selects the default avatar while none is chosen", () => {
    expect(selectResolvedAvatar({ avatar: null })).toEqual({ icon: "user", color: "black" });
  });

  it("selects the stored ids untouched, whatever version wrote them", () => {
    const avatar = mockAvatarSliceState({ icon: "robot", color: "yellow" });

    expect(selectResolvedAvatar({ avatar })).toEqual({ icon: "robot", color: "yellow" });
  });

  it("returns the same resolved avatar while the ids do not change", () => {
    const avatar = mockAvatarSliceState();
    const copy = avatar === null ? null : { ...avatar };

    expect(selectResolvedAvatar({ avatar })).toBe(selectResolvedAvatar({ avatar: copy }));
  });

  it("is mounted under its own name", () => {
    expect(avatarSlice.reducerPath).toBe("avatar");
  });
});
