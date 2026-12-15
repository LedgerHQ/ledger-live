import React from "react";
import { render, screen } from "@tests/test-renderer";
import { SnackbarsToolScreen } from "./SnackbarsToolScreen";

const mockPushToast = jest.fn();
jest.mock("~/actions/toast", () => ({
  useToastsActions: () => ({ pushToast: mockPushToast, dismissToast: jest.fn() }),
}));

describe("SnackbarsToolScreen", () => {
  beforeEach(() => mockPushToast.mockClear());

  it("pushes a toast with an incremented id each time", async () => {
    const { user } = render(<SnackbarsToolScreen />);

    await user.press(screen.getByText("Push a toast with an incremented id 🎲"));
    await user.press(screen.getByText("Push a toast with an incremented id 🎲"));

    expect(mockPushToast).toHaveBeenNthCalledWith(1, {
      id: "toast-0",
      type: "success",
      icon: "success",
      title: "toast-0: Example of a snackbar 🥨",
    });
    expect(mockPushToast).toHaveBeenNthCalledWith(2, expect.objectContaining({ id: "toast-1" }));
  });

  it("pushes a toast with the same id", async () => {
    const { user } = render(<SnackbarsToolScreen />);

    await user.press(screen.getByText("Push a toast with the same id 🍾"));

    expect(mockPushToast).toHaveBeenCalledWith({
      id: "debug_toast",
      type: "success",
      icon: "success",
      title: "Example of a snackbar 🥨",
    });
  });
});
