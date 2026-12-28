import { AvatarColorIdSchema, AvatarIconIdSchema } from "@domain/entity-avatar";
import { mockAvatar } from "@domain/entity-avatar/schema.mock";
import { getAvatarColorSwatchUrl, getAvatarIconThumbnailUrl, getAvatarUrl } from "./urls";

const baseUrl = "https://lw-icons.ledger.com/cdn/Avatars/v1/192x192";

describe("avatar urls", () => {
  it("builds the avatar url from its colour and icon", () => {
    expect(getAvatarUrl(mockAvatar({ icon: "beer", color: "yellow" }))).toBe(
      `${baseUrl}/yellow/beer.png`,
    );
  });

  it("builds the icon thumbnail url on the white background", () => {
    expect(getAvatarIconThumbnailUrl(AvatarIconIdSchema.parse("dog"))).toBe(
      `${baseUrl}/white/dog.png`,
    );
  });

  it("builds the colour swatch url", () => {
    expect(getAvatarColorSwatchUrl(AvatarColorIdSchema.parse("blue"))).toBe(
      `${baseUrl}/backgrounds/blue.png`,
    );
  });
});
