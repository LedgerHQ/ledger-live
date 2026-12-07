import React from "react";
import { Text } from "react-native";
import { render, screen } from "@tests/test-renderer";
import { TooltipToolScreen } from "./TooltipToolScreen";

jest.mock("~/components/TooltipLabel", () => ({
  __esModule: true,
  default: ({ label, tooltip }: { label: string; tooltip: string }) => (
    <Text>{`${label} / ${tooltip}`}</Text>
  ),
}));

describe("TooltipToolScreen", () => {
  it("renders the app tooltip label with the demo wording", () => {
    render(<TooltipToolScreen />);

    expect(screen.getByText("Tooltip demo")).toBeOnTheScreen();
    expect(
      screen.getByText("Tap for info / This is a tooltip example for testing."),
    ).toBeOnTheScreen();
  });
});
