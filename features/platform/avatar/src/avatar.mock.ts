import { http, HttpResponse } from "msw";
import { AvatarCatalogueSchema } from "@domain/entity-avatar";
import { LW_ICONS_CDN_URL } from "./urls";

export const avatarCatalogueMock = AvatarCatalogueSchema.parse({
  icons: [
    "basketball",
    "beer",
    "billiard",
    "cherry",
    "chess",
    "dog",
    "duck",
    "frog",
    "hammer",
    "horseshoe",
    "icecream",
    "skull",
    "user",
  ],
  colors: ["black", "blue", "green", "purple", "white", "yellow"],
});

export const avatarManifestHandlers = [
  http.get(`${LW_ICONS_CDN_URL}/Avatars/v1/manifest.json`, () =>
    HttpResponse.json(avatarCatalogueMock),
  ),
];
