import React from "react";
import { render, screen, userEvent } from "@testing-library/react-native";
import { karaokeTestIds } from "@shared/ui-karaoke/native";
import { TestProviders } from "../../__tests__/TestProviders";
import { karaokeCopy } from "../../__tests__/karaokeCopy";
import { SuccessScreen } from "./Success";

describe("SuccessScreen", () => {
  it("should finish once, after the last phrase", async () => {
    const onFinish = jest.fn();
    const user = userEvent.setup();
    render(
      <TestProviders resources={karaokeCopy}>
        <SuccessScreen onFinish={onFinish} />
      </TestProviders>,
    );

    expect(screen.getByText("Your device is ready.")).toBeOnTheScreen();
    expect(onFinish).not.toHaveBeenCalled();

    await user.press(screen.getByTestId(karaokeTestIds.advance));

    expect(screen.getByText("Your wallet is ready.")).toBeOnTheScreen();
    expect(onFinish).not.toHaveBeenCalled();

    await user.press(screen.getByTestId(karaokeTestIds.advance));

    expect(onFinish).toHaveBeenCalledTimes(1);
  });
});
