import { createSelector, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { initialAvatarState, resolveAvatar } from "./schema";
import type { AvatarState, StoredAvatar } from "./types";

export const avatarSlice = createSlice({
  name: "avatar",
  initialState: initialAvatarState as StoredAvatar,
  reducers: {
    setAvatar: (_state, { payload }: PayloadAction<AvatarState>): StoredAvatar => ({
      icon: payload.icon,
      color: payload.color,
    }),
  },
  selectors: {
    selectAvatar: (state): StoredAvatar => state,
    selectResolvedAvatar: createSelector(
      [(state: StoredAvatar) => state?.icon, (state: StoredAvatar) => state?.color],
      (icon, color) =>
        resolveAvatar(icon === undefined || color === undefined ? null : { icon, color }),
    ),
  },
});

export const { setAvatar } = avatarSlice.actions;
export const { selectAvatar, selectResolvedAvatar } = avatarSlice.selectors;
export default avatarSlice.reducer;
