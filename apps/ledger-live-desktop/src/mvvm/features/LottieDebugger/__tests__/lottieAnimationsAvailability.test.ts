import { getDeviceAnimation } from "~/renderer/components/DeviceAction/animations";
import { LOTTIE_ANIMATION_KEYS, LOTTIE_DEVICE_MODEL_IDS } from "../const";

describe("the animations the Lottie debugger offers", () => {
  it.each(LOTTIE_DEVICE_MODEL_IDS)("exist in light and dark for every key on %s", modelId => {
    const missing = LOTTIE_ANIMATION_KEYS.flatMap(key =>
      (["light", "dark"] as const)
        .filter(theme => !getDeviceAnimation(modelId, theme, key))
        .map(theme => `${key}/${theme}`),
    );

    expect(missing).toEqual([]);
  });
});
