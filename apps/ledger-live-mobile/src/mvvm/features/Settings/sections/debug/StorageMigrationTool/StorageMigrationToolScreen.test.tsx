import React from "react";
import { render, screen } from "@tests/test-renderer";
import { copyToClipboard } from "@shared/clipboard";
import storage from "LLM/storage";
import { StorageMigrationToolScreen } from "./StorageMigrationToolScreen";

jest.mock("LLM/storage", () => ({
  __esModule: true,
  default: { getState: jest.fn(), migrate: jest.fn(), stringify: jest.fn() },
}));

jest.mock("@shared/clipboard", () => ({ copyToClipboard: jest.fn() }));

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

  it("copies the storage without the Agent Intent identity", async () => {
    jest.mocked(storage.getState).mockReturnValue(stateWith("completed"));
    jest
      .mocked(storage.stringify)
      .mockResolvedValue(
        JSON.stringify({ settings: {}, agentIntentIdentity: { production: { secret: "key" } } }),
      );
    const { user } = render(<StorageMigrationToolScreen />);

    await user.press(screen.getByText("Copy"));

    expect(copyToClipboard).toHaveBeenCalledWith(
      JSON.stringify({ settings: {}, agentIntentIdentity: "[redacted]" }),
    );
  });
});
