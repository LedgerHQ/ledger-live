import React from "react";
import { Alert } from "react-native";
import { act, fireEvent, render, screen } from "@tests/test-renderer";
import { MockAccountsByTypeToolScreen } from "./MockAccountsByTypeToolScreen";

describe("MockAccountsByTypeToolScreen", () => {
  it("asks for confirmation before generating accounts", async () => {
    const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(jest.fn());

    const { user } = render(<MockAccountsByTypeToolScreen />);
    const [, stablecoinsSwitch, stocksSwitch] = screen.getAllByRole("switch");
    await act(async () => {
      fireEvent(stablecoinsSwitch, "checkedChange", false);
      fireEvent(stocksSwitch, "checkedChange", false);
    });
    await user.press(screen.getByText("Generate accounts"));

    expect(screen.getByText("Crypto accounts count")).toBeOnTheScreen();
    expect(alertSpy).toHaveBeenCalledWith(
      "This will erase existing accounts",
      "Continue?",
      expect.any(Array),
      { cancelable: true },
    );
    alertSpy.mockRestore();
  });
});
