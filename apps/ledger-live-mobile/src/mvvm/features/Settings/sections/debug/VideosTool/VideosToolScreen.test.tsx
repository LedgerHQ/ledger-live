import React from "react";
import { Text } from "react-native";
import { render, screen } from "@tests/test-renderer";
import { VideosToolScreen } from "./VideosToolScreen";

jest.mock("react-native-video", () => ({
  __esModule: true,
  default: ({ resizeMode }: { resizeMode: string }) => <Text>{`video ${resizeMode}`}</Text>,
}));
jest.mock("../../../../../../../assets/videos", () => ({
  __esModule: true,
  default: { first: 1, second: 2 },
}));

describe("VideosToolScreen", () => {
  it("plays the first video and steps through the others", async () => {
    const { user } = render(<VideosToolScreen />);
    expect(screen.getByText("Showing 'first'")).toBeOnTheScreen();
    expect(screen.getByLabelText("Previous video")).toBeDisabled();

    await user.press(screen.getByLabelText("Next video"));

    expect(screen.getByText("Showing 'second'")).toBeOnTheScreen();
    expect(screen.getByLabelText("Next video")).toBeDisabled();
  });

  it("changes how the video is resized", async () => {
    const { user } = render(<VideosToolScreen />);
    expect(screen.getAllByText("video contain").length).toBeGreaterThan(0);

    await user.press(screen.getByText("cover"));

    expect(screen.getAllByText("video cover").length).toBeGreaterThan(0);
  });
});
