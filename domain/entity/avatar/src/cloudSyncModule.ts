import { z } from "zod";
import type { CloudSyncDataManager } from "@shared/cloud-sync-module";
import { AvatarColorIdSchema, AvatarIconIdSchema, defaultAvatar } from "./schema";
import type { AvatarState, StoredAvatar } from "./types";

// Wire format shared by every app version: optional fields only, a change needs a migration
const AvatarDistantSchema = z.object({
  icon: z.string().optional(),
  color: z.string().optional(),
});

type AvatarDistantState = z.infer<typeof AvatarDistantSchema>;

function hasChosenAvatar(distant: AvatarDistantState): boolean {
  return distant.icon !== undefined || distant.color !== undefined;
}

function fromDistant(distant: AvatarDistantState): AvatarState {
  return {
    icon: distant.icon === undefined ? defaultAvatar.icon : AvatarIconIdSchema.parse(distant.icon),
    color:
      distant.color === undefined ? defaultAvatar.color : AvatarColorIdSchema.parse(distant.color),
  };
}

function isSameAvatar(a: AvatarState, b: AvatarState): boolean {
  return a.icon === b.icon && a.color === b.color;
}

function isSameDistantChoice(a: AvatarDistantState, b: AvatarDistantState): boolean {
  return a.icon === b.icon && a.color === b.color;
}

export const avatarSyncModule: CloudSyncDataManager<
  StoredAvatar,
  AvatarState,
  typeof AvatarDistantSchema
> = {
  schema: AvatarDistantSchema,

  diffLocalToDistant(localData, latestState) {
    if (localData === null) return { hasChanges: false, nextState: latestState ?? {} };

    const nextState = { ...latestState, icon: localData.icon, color: localData.color };
    if (latestState === null) return { hasChanges: true, nextState };

    return { hasChanges: !isSameDistantChoice(latestState, nextState), nextState };
  },

  async resolveIncrementalUpdate(localData, latestState, incomingState) {
    if (incomingState === null || !hasChosenAvatar(incomingState)) {
      return { hasChanges: false as const };
    }
    const incomingAvatar = fromDistant(incomingState);

    if (localData === null) return { hasChanges: true as const, update: incomingAvatar };
    const isUnchangedRemotely =
      incomingState === latestState ||
      (latestState !== null && isSameDistantChoice(incomingState, latestState));
    if (isUnchangedRemotely || isSameAvatar(localData, incomingAvatar)) {
      return { hasChanges: false as const };
    }
    return { hasChanges: true as const, update: incomingAvatar };
  },

  applyUpdate(_localData, update) {
    return update;
  },
};
