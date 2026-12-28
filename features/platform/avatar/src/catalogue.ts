import { useCallback, useMemo } from "react";
import { useGetAvatarCatalogueQuery } from "@domain/api-avatar";
import {
  DEFAULT_AVATAR_COLOR_ID,
  DEFAULT_AVATAR_ICON_ID,
  type AvatarCatalogue,
} from "@domain/entity-avatar";

export type AvatarCatalogueState =
  | Readonly<{ status: "loading" }>
  | Readonly<{ status: "error"; retry: () => void }>
  | Readonly<{ status: "ready"; catalogue: AvatarCatalogue }>;

function putFirst(ids: readonly string[], first: string): readonly string[] {
  return ids.includes(first) ? [first, ...ids.filter(id => id !== first)] : ids;
}

export function useAvatarCatalogue({
  isEnabled,
}: Readonly<{ isEnabled: boolean }>): AvatarCatalogueState {
  const { data, isError, refetch } = useGetAvatarCatalogueQuery(undefined, { skip: !isEnabled });
  const retry = useCallback(() => {
    void refetch();
  }, [refetch]);

  return useMemo<AvatarCatalogueState>(() => {
    if (data) {
      return {
        status: "ready",
        catalogue: {
          icons: putFirst(data.icons, DEFAULT_AVATAR_ICON_ID),
          colors: putFirst(data.colors, DEFAULT_AVATAR_COLOR_ID),
        },
      };
    }
    return isError ? { status: "error", retry } : { status: "loading" };
  }, [data, isError, retry]);
}
