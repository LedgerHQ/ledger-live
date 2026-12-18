import { http, HttpResponse } from "msw";

const MANIFEST_URL = "https://lw-icons.ledger.com/cdn/Avatars/v1/manifest.json";

const handlers = [
  http.get(MANIFEST_URL, () =>
    HttpResponse.json({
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
    }),
  ),
];

export default handlers;
