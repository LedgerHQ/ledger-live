import React from "react";
import { render, screen } from "@tests/test-renderer";
import storage from "LLM/storage";
import { StorageMigrationToolScreen } from "./StorageMigrationToolScreen";

jest.mock("LLM/storage", () => ({
  __esModule: true,
  default: { getState: jest.fn(), migrate: jest.fn() },
}));

const stateWith = (migrationStatus: "not-started" | "completed") => ({
  storageType: "MMKV" as const,
  numberOfReadErrors: 2,
  migrationStatus,
});

describe("StorageMigrationToolScreen", () => {
  it("shows the summary, then the new status after a migration", async () => {
    jest.mocked(storage.getState).mockReturnValue(stateWith("not-started"));
    jest.mocked(storage.migrate).mockImplementation(async () => {
      jest.mocked(storage.getState).mockReturnValue(stateWith("completed"));
    });
    const { user } = render(<StorageMigrationToolScreen />);
    expect(screen.getByText("Storage type: MMKV and 2 errors")).toBeOnTheScreen();
    expect(screen.getByText("not-started")).toBeOnTheScreen();

    await user.press(screen.getByText("Migrate"));

    expect(await screen.findByText("completed")).toBeOnTheScreen();
  });
});
