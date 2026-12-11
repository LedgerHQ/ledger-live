import React from "react";
import { track } from "@shared/analytics";
import { DeviceModelId } from "@ledgerhq/devices";
import { render, screen, withFlagOverrides } from "@tests/test-renderer";
import { i18n } from "~/context/Locale";
import { karaokeTestIds } from "@shared/ui-karaoke/native";
import { unseededIntroKaraokeTestIds } from "@features/flow-device-onboarding/testing";
import { WithDeviceOnboardingFlowPorts } from "LLM/features/DeviceOnboarding/ports/WithDeviceOnboardingFlowPorts";
import { UnseededIntroKaraokeScreen, type UnseededIntroKaraokeScreenProps } from "./index";

function Intro(props: UnseededIntroKaraokeScreenProps) {
  return (
    <WithDeviceOnboardingFlowPorts>
      <UnseededIntroKaraokeScreen {...props} />
    </WithDeviceOnboardingFlowPorts>
  );
}

const introPhrases = [
  i18n.t("deviceOnboarding.karaoke.intro.takeControl"),
  i18n.t("deviceOnboarding.karaoke.intro.keysStayWithYou"),
  i18n.t("deviceOnboarding.karaoke.intro.nothingMoves"),
  i18n.t("deviceOnboarding.karaoke.intro.setUp"),
];
const tapToContinue = i18n.t("deviceOnboarding.karaoke.tapToContinue");
const startGenuineCheck = i18n.t("deviceOnboarding.karaoke.intro.cta");
const closeLabel = i18n.t("deviceOnboarding.checks.close");
const counterfeitTitle = i18n.t("onboarding.counterfeitWarning.title");
const counterfeitContinue = i18n.t("onboarding.counterfeitWarning.cta.primary");

function renderIntro({
  deviceModelId = DeviceModelId.stax,
  warningEnabled = false,
}: { deviceModelId?: DeviceModelId; warningEnabled?: boolean } = {}) {
  const onFinish = jest.fn(() => true);
  const onClose = jest.fn();
  const view = render(
    <Intro deviceModelId={deviceModelId} onFinish={onFinish} onClose={onClose} />,
    {
      overrideInitialState: withFlagOverrides({
        lwmOnboardingCounterfeitWarning: { enabled: warningEnabled },
      }),
    },
  );
  return { ...view, onFinish, onClose };
}

async function tapToLastPhrase(user: ReturnType<typeof renderIntro>["user"]) {
  for (const phrase of introPhrases.slice(1)) {
    await user.press(screen.getByTestId(karaokeTestIds.advance));
    expect(screen.getByText(phrase)).toBeOnTheScreen();
  }
}

describe("UnseededIntroKaraokeScreen", () => {
  it("should show the 4 intro phrases one by one, then the action", async () => {
    const { user, onFinish } = renderIntro();

    expect(screen.getByText(introPhrases[0])).toBeOnTheScreen();
    expect(screen.queryByText(introPhrases[1])).toBeNull();
    expect(screen.getByText(tapToContinue)).toBeVisible();

    for (const phrase of introPhrases.slice(1)) {
      await user.press(screen.getByTestId(karaokeTestIds.advance));
      expect(screen.getByText(phrase)).toBeOnTheScreen();
    }

    expect(screen.queryByText(tapToContinue)).toBeNull();
    expect(onFinish).not.toHaveBeenCalled();

    await user.press(screen.getByRole("button", { name: startGenuineCheck }));

    expect(onFinish).toHaveBeenCalledTimes(1);
  });

  it("should not show the action before the last phrase", async () => {
    const { user } = renderIntro();

    await user.press(screen.getByTestId(karaokeTestIds.advance));

    expect(screen.queryByTestId(unseededIntroKaraokeTestIds.action)).toBeNull();
  });

  it("should close without finishing", async () => {
    const { user, onClose, onFinish } = renderIntro();

    await user.press(screen.getByRole("button", { name: closeLabel }));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onFinish).not.toHaveBeenCalled();
  });

  describe("counterfeit warning", () => {
    it("should open the drawer instead of finishing on a Nano with the flag on", async () => {
      const { user, onFinish } = renderIntro({
        deviceModelId: DeviceModelId.nanoX,
        warningEnabled: true,
      });

      await tapToLastPhrase(user);
      await user.press(screen.getByRole("button", { name: startGenuineCheck }));

      expect(await screen.findByText(counterfeitTitle)).toBeVisible();
      expect(onFinish).not.toHaveBeenCalled();

      await user.press(screen.getByRole("button", { name: counterfeitContinue }));

      expect(onFinish).toHaveBeenCalledTimes(1);
    });

    it("should finish right away on a Stax even with the flag on", async () => {
      const { user, onFinish } = renderIntro({
        deviceModelId: DeviceModelId.stax,
        warningEnabled: true,
      });

      await tapToLastPhrase(user);
      await user.press(screen.getByRole("button", { name: startGenuineCheck }));

      expect(onFinish).toHaveBeenCalledTimes(1);
      expect(screen.queryByText(counterfeitTitle)).toBeNull();
    });

    it("should finish right away on a Nano with the flag off", async () => {
      const { user, onFinish } = renderIntro({ deviceModelId: DeviceModelId.nanoX });

      await tapToLastPhrase(user);
      await user.press(screen.getByRole("button", { name: startGenuineCheck }));

      expect(onFinish).toHaveBeenCalledTimes(1);
    });

    it("should not report a close click when another sheet hides the warning", async () => {
      const { user, onFinish, rerender } = renderIntro({
        deviceModelId: DeviceModelId.nanoX,
        warningEnabled: true,
      });
      await tapToLastPhrase(user);
      await user.press(screen.getByRole("button", { name: startGenuineCheck }));
      expect(await screen.findByText(counterfeitTitle)).toBeVisible();
      jest.mocked(track).mockClear();

      rerender(
        <Intro
          deviceModelId={DeviceModelId.nanoX}
          suspendSheets
          onFinish={onFinish}
          onClose={jest.fn()}
        />,
      );

      expect(track).not.toHaveBeenCalledWith("button_clicked", expect.anything());
      expect(onFinish).not.toHaveBeenCalled();
    });
  });
});
