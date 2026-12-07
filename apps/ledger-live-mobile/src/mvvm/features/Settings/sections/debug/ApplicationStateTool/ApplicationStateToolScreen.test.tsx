import React from "react";
import { render, screen } from "@tests/test-renderer";
import { ApplicationStateToolScreen } from "./ApplicationStateToolScreen";
import { useApplicationStateAdapter } from "./useApplicationStateAdapter";

jest.mock("./useApplicationStateAdapter");

const onConfirm = jest.fn();

describe("ApplicationStateToolScreen", () => {
  beforeEach(() => {
    onConfirm.mockClear();
    jest.mocked(useApplicationStateAdapter).mockReturnValue({
      state: { name: "ledger", flags: { beta: false } },
      onConfirm,
      onExport: jest.fn(),
      onDebug: undefined,
    });
  });

  it("toggles a nested boolean and confirms the new state", async () => {
    const { user } = render(<ApplicationStateToolScreen />);

    await user.press(screen.getByText("flags"));
    await user.press(screen.getByText("beta"));
    await user.press(screen.getAllByText("Confirm")[0]);

    expect(onConfirm).toHaveBeenCalledWith({ name: "ledger", flags: { beta: true } });
  });

  it("drops the changes on restore", async () => {
    const { user } = render(<ApplicationStateToolScreen />);

    await user.press(screen.getByText("flags"));
    await user.press(screen.getByText("beta"));
    await user.press(screen.getByText("Restore"));

    expect(screen.getByText("Read and modify the application state.")).toBeOnTheScreen();
  });
});
