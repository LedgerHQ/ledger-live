import type { Config } from "tailwindcss";
import { ledgerLivePreset } from "@ledgerhq/lumen-design-core";

const SEARCH_PLACEHOLDER_SLIDE = "400ms cubic-bezier(0, 0, 0.58, 1) forwards";
const LOADING_OVERLAY_STRIP_HEIGHT = 1249;
const LOADING_OVERLAY_PATTERN_REPEAT_HEIGHT = 848.57;
const LOADING_OVERLAY_PATTERN_REPEAT = "1.339s linear infinite";

const config = {
  content: [
    "./src/**/*.{js,ts,jsx,tsx}",
    "../../features/**/src/**/*.{ts,tsx}",
    "../../shared/**/src/**/*.{ts,tsx}",
    "../../devtools/**/src/**/*.{ts,tsx}",
  ],
  presets: [ledgerLivePreset],
  theme: {
    extend: {
      keyframes: {
        "loading-overlay-rise": {
          to: {
            transform: `translateY(-${(LOADING_OVERLAY_PATTERN_REPEAT_HEIGHT / LOADING_OVERLAY_STRIP_HEIGHT) * 100}%)`,
          },
        },
        "search-placeholder-slide-in": {
          from: { transform: "translateY(48px)", opacity: "0" },
          to: { transform: "translateY(0)", opacity: "1" },
        },
        "search-placeholder-slide-out": {
          "0%": { transform: "translateY(0)", opacity: "1" },
          "75%": { transform: "translateY(-75%)", opacity: "0" },
          "100%": { transform: "translateY(-100%)", opacity: "0" },
        },
      },
      animation: {
        "loading-overlay-rise": `loading-overlay-rise ${LOADING_OVERLAY_PATTERN_REPEAT}`,
        "search-placeholder-slide-in": `search-placeholder-slide-in ${SEARCH_PLACEHOLDER_SLIDE}`,
        "search-placeholder-slide-out": `search-placeholder-slide-out ${SEARCH_PLACEHOLDER_SLIDE}`,
      },
    },
  },
} satisfies Config;

export default config;
