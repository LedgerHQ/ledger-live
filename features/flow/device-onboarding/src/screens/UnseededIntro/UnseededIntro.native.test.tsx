import React from "react";
import { Text } from "react-native";
import { DeviceModelId } from "@ledgerhq/device-management-kit";
import { render, screen, userEvent } from "@testing-library/react-native";
import { karaokeTestIds } from "@shared/ui-karaoke/native";
import { TestProviders } from "../../__tests__/TestProviders";
import { karaokeCopy } from "../../__tests__/karaokeCopy";
import { DeviceOnboardingFlowPortsProvider } from "../../hooks/DeviceOnboardingFlowPortsProvider";
import type { DeviceOnboardingFlowPorts } from "../../model/ports";
import { unseededIntroKaraokeTestIds } from "../../testIds";
import { UnseededIntroScreen } from "./UnseededIntro";

const ports: DeviceOnboardingFlowPorts = {
  renderCounterfeitWarning: ({ isOpen }) => (isOpen ? <Text>counterfeit-warning</Text> : null),
};

function renderIntro(counterfeitWarningEnabled: boolean) {
  const onFinish = jest.fn(() => true);
  const onClose = jest.fn();
  render(
    <TestProviders resources={karaokeCopy}>
      <DeviceOnboardingFlowPortsProvider ports={ports}>
        <UnseededIntroScreen
          deviceModelId={DeviceModelId.NANO_X}
          counterfeitWarningEnabled={counterfeitWarningEnabled}
          onFinish={onFinish}
          onClose={onClose}
        />
      </DeviceOnboardingFlowPortsProvider>
    </TestProviders>,
  );
  return { onFinish, onClose, user: userEvent.setup() };
}

async function tapToAction(user: ReturnType<typeof userEvent.setup>) {
  for (let tap = 0; tap < 3; tap++) await user.press(screen.getByTestId(karaokeTestIds.advance));
}

describe("UnseededIntroScreen", () => {
  it("should show the app's counterfeit warning before a legacy Nano goes on", async () => {
    const { user, onFinish } = renderIntro(true);
    await tapToAction(user);

    await user.press(screen.getByTestId(unseededIntroKaraokeTestIds.action));

    expect(screen.getByText("counterfeit-warning")).toBeOnTheScreen();
    expect(onFinish).not.toHaveBeenCalled();
  });

  it("should go on right away without the warning flag", async () => {
    const { user, onFinish } = renderIntro(false);
    await tapToAction(user);

    await user.press(screen.getByTestId(unseededIntroKaraokeTestIds.action));

    expect(screen.queryByText("counterfeit-warning")).toBeNull();
    expect(onFinish).toHaveBeenCalledTimes(1);
  });

  it("should close from the close bar", async () => {
    const { user, onClose } = renderIntro(false);

    await user.press(screen.getByTestId(unseededIntroKaraokeTestIds.close));

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
