import { englishCopy } from "./englishCopy";

const { karaoke } = englishCopy.deviceOnboarding;

export const karaokeCopy = {
  en: {
    translation: {
      deviceOnboarding: {
        checks: { close: englishCopy.deviceOnboarding.checks.close },
        karaoke: {
          tapToContinue: karaoke.tapToContinue,
          intro: karaoke.intro,
          success: karaoke.success,
        },
      },
    },
  },
};
