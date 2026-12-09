import React from "react";
import { render, screen, userEvent } from "@testing-library/react-native";
import { karaokeTestIds } from "@shared/ui-karaoke/native";
import { TestProviders } from "../../__tests__/TestProviders";
import { englishCopy } from "../../__tests__/englishCopy";
import { karaokeCopy } from "../../__tests__/karaokeCopy";
import { unseededSuccessKaraokeTestIds } from "../../testIds";
import { UnseededSuccessScreen } from "./UnseededSuccess";

const { success } = englishCopy.deviceOnboarding.karaoke;

describe("UnseededSuccessScreen", () => {
  it("should hand the exit to the app from the action", async () => {
    const onDone = jest.fn();
    const user = userEvent.setup();
    render(
      <TestProviders resources={karaokeCopy}>
        <UnseededSuccessScreen onDone={onDone} />
      </TestProviders>,
    );

    expect(screen.getByText(success.allSet)).toBeOnTheScreen();
    await user.press(screen.getByTestId(karaokeTestIds.advance));
    expect(screen.getByText(success.timeToExplore)).toBeOnTheScreen();

    await user.press(screen.getByTestId(unseededSuccessKaraokeTestIds.action));

    expect(onDone).toHaveBeenCalledTimes(1);
  });
});
