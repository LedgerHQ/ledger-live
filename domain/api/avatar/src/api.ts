import { AvatarCatalogueSchema, type AvatarCatalogue } from "@domain/entity-avatar";
import { lwIconsApi } from "@shared/api-services";
import { describeSchemaFailure } from "./internals";

export const AVATAR_MANIFEST_PATH = "/Avatars/v1/manifest.json";

const ONE_HOUR_IN_SECONDS = 60 * 60;

/**
 * Avatar catalogue endpoint, injected into the shared lw-icons CDN api. It shares that api's reducer,
 * middleware and cache with every other lw-icons use case.
 */
export const avatarApi = lwIconsApi.injectEndpoints({
  endpoints: build => ({
    getAvatarCatalogue: build.query<AvatarCatalogue, void>({
      query: () => AVATAR_MANIFEST_PATH,
      responseSchema: AvatarCatalogueSchema,
      catchSchemaFailure: describeSchemaFailure,
      keepUnusedDataFor: ONE_HOUR_IN_SECONDS,
    }),
  }),
});

export const { useGetAvatarCatalogueQuery } = avatarApi;

export type AvatarApi = typeof avatarApi;
