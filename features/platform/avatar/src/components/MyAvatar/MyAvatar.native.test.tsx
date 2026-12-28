import React from "react";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { MyAvatar } from "./MyAvatar";

describe("MyAvatar", () => {
  it("shows the avatar at the given url", () => {
    render(<MyAvatar url="https://cdn.test/yellow/beer.png" label="My avatar" testID="avatar" />);

    expect(screen.getByTestId("avatar")).toHaveProp("src", "https://cdn.test/yellow/beer.png");
    expect(screen.getByTestId("avatar")).toHaveProp("alt", "My avatar");
  });

  it("defaults to a small avatar", () => {
    render(<MyAvatar url="https://cdn.test/a.png" label="My avatar" testID="avatar" />);

    expect(screen.getByTestId("avatar")).toHaveProp("size", "sm");
  });

  it("applies the ring appearance", () => {
    render(
      <MyAvatar
        url="https://cdn.test/a.png"
        label="My avatar"
        appearance="thick"
        testID="avatar"
      />,
    );

    expect(screen.getByTestId("avatar")).toHaveProp("appearance", "thick");
  });

  it("becomes a button when it can be pressed", () => {
    const onPress = jest.fn();
    render(
      <MyAvatar url="https://cdn.test/a.png" label="Edit" onActivate={onPress} testID="avatar" />,
    );

    fireEvent.press(screen.getByTestId("avatar"));

    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
