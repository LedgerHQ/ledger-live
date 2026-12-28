import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { MyAvatar } from "./MyAvatar";

describe("MyAvatar", () => {
  it("is announced as an image with its label", () => {
    render(<MyAvatar url="https://cdn.test/a.png" label="My avatar" />);

    expect(screen.getByRole("img", { name: "My avatar" })).toBeVisible();
  });

  it("is hidden from assistive technologies when it is decorative", () => {
    render(<MyAvatar url="https://cdn.test/a.png" label="My avatar" ariaHidden testID="avatar" />);

    expect(screen.getByTestId("avatar")).toHaveAttribute("aria-hidden", "true");
  });

  it("becomes a button when it can be pressed", () => {
    const onPress = jest.fn();
    render(
      <MyAvatar url="https://cdn.test/a.png" label="Edit" onActivate={onPress} testID="avatar" />,
    );

    fireEvent.click(screen.getByTestId("avatar"));

    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
