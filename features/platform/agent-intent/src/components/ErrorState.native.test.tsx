import React from "react";
import { screen, userEvent } from "@testing-library/react-native";
import { renderWithProviders } from "../testing/renderWithProviders";
import { ErrorState } from "./ErrorState";

describe("ErrorState (Native)", () => {
  it("should explain the error and retry", async () => {
    const onRetry = jest.fn();
    const user = userEvent.setup();
    renderWithProviders(
      <ErrorState description="We could not load your agents." onRetry={onRetry} />,
    );

    expect(screen.getByText("Something went wrong")).toBeVisible();
    expect(screen.getByText("We could not load your agents.")).toBeVisible();
    await user.press(screen.getByRole("button", { name: "Try again" }));

    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("should close only when the screen can be left", async () => {
    const onClose = jest.fn();
    const user = userEvent.setup();
    const { rerender } = renderWithProviders(
      <ErrorState description="d" onRetry={jest.fn()} onClose={onClose} />,
    );

    await user.press(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalledTimes(1);

    rerender(<ErrorState description="d" onRetry={jest.fn()} />);
    expect(screen.queryByRole("button", { name: "Close" })).toBeNull();
  });
});
