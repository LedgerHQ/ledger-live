import { AvatarCatalogueSchema, type AvatarCatalogue } from "@domain/entity-avatar";
import { lwIconsApi } from "@shared/api-services";
import { AVATAR_CATALOGUE_KEEP_UNUSED_DATA_FOR, describeSchemaFailure } from "./internals";

export const AVATAR_TAGS = ["AvatarCatalogue"] as const;

export const avatarApi = lwIconsApi.enhanceEndpoints({ addTagTypes: AVATAR_TAGS }).injectEndpoints({
  endpoints: build => ({
    getAvatarCatalogue: build.query<AvatarCatalogue, void>({
      query: () => "/Avatars/v1/manifest.json",
      providesTags: ["AvatarCatalogue"],
      responseSchema: AvatarCatalogueSchema,
      catchSchemaFailure: describeSchemaFailure,
      keepUnusedDataFor: AVATAR_CATALOGUE_KEEP_UNUSED_DATA_FOR,
    }),
  }),
});

export const { useGetAvatarCatalogueQuery } = avatarApi;
