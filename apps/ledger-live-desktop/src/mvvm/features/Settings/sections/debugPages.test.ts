import { LOTTIE_ANIMATION_KEYS } from "@features/flow-settings-debug/web";
import { getDeviceAnimation } from "~/renderer/components/DeviceAction/animations";
import { LOTTIE_DEVICE_MODELS, isDesktopDebugPage } from "./debugPages";

it.each(["constructor", "toString"])("has no desktop Debug page at %p", address => {
  expect(isDesktopDebugPage(address)).toBe(false);
});

it.each(LOTTIE_DEVICE_MODELS.map(({ id }) => id))(
  "has every Lottie animation in light and dark on %s",
  modelId => {
    const missing = LOTTIE_ANIMATION_KEYS.flatMap(key =>
      (["light", "dark"] as const)
        .filter(theme => !getDeviceAnimation(modelId, theme, key))
        .map(theme => `${key}/${theme}`),
    );

    expect(missing).toEqual([]);
  },
);
