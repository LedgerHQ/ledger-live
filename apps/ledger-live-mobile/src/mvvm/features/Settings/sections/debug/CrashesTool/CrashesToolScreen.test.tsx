import React from "react";
import { Text } from "react-native";
import { render, screen } from "@tests/test-renderer";
import { CrashesToolScreen } from "./CrashesToolScreen";

jest.mock("~/components/GenericErrorView", () => ({
  __esModule: true,
  default: ({ error }: { error: Error }) => <Text>{`handled: ${error.message}`}</Text>,
}));

describe("CrashesToolScreen", () => {
  it("renders the handled error component with the debug error", async () => {
    const { user } = render(<CrashesToolScreen />);

    await user.press(screen.getByText("Render handled error component"));

    expect(screen.getByText("handled: DEBUG render crash error")).toBeOnTheScreen();
  });
});
