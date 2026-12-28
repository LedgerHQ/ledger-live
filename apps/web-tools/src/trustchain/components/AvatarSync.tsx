import React from "react";
import { Button } from "@ledgerhq/lumen-ui-react";
import { AvatarColorIdSchema, AvatarIconIdSchema, type StoredAvatar } from "@domain/entity-avatar";

export const SAMPLE_ICON_IDS = ["user", "basketball", "beer", "dog", "duck"] as const;
export const SAMPLE_COLOR_IDS = ["black", "blue", "green", "yellow"] as const;

function nextId<T extends string>(ids: readonly T[], current: string | undefined): T {
  const knownIds: readonly string[] = ids;
  const index = current === undefined ? -1 : knownIds.indexOf(current);
  return ids[(index + 1) % ids.length];
}

export function nextAvatar(avatar: StoredAvatar): NonNullable<StoredAvatar> {
  return {
    icon: AvatarIconIdSchema.parse(nextId(SAMPLE_ICON_IDS, avatar?.icon)),
    color: AvatarColorIdSchema.parse(nextId(SAMPLE_COLOR_IDS, avatar?.color)),
  };
}

type AvatarSyncProps = Readonly<{
  avatar: StoredAvatar;
  onPickNext: () => void;
}>;

export function AvatarSync({ avatar, onPickNext }: AvatarSyncProps) {
  return (
    <section className="mx-16 my-10 border-t border-base pt-16" aria-labelledby="avatar-title">
      <h3 id="avatar-title" className="heading-5 mb-12 text-base">
        Avatar
      </h3>
      <div className="flex flex-wrap items-center gap-8">
        <p className="body-2 text-muted">
          {avatar === null ? "Not chosen" : `Icon: ${avatar.icon}, color: ${avatar.color}`}
        </p>
        <Button size="sm" type="button" onClick={onPickNext}>
          Pick next avatar
        </Button>
      </div>
    </section>
  );
}
