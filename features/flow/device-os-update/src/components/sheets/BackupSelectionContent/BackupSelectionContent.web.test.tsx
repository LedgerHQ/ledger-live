import React from "react";
import { render, screen } from "../../../__tests__/render";
import { BackupSelectionContent } from "./BackupSelectionContent";

const backupCreatedAt = new Date(2026, 8, 12, 0, 30);

function renderContent({ onUseExisting = jest.fn(), onCreateNew = jest.fn() } = {}) {
  return render(
    <BackupSelectionContent
      productName="Ledger Nano Gen5"
      backupCreatedAt={backupCreatedAt}
      onUseExisting={onUseExisting}
      onCreateNew={onCreateNew}
    />,
  );
}

describe("BackupSelectionContent", () => {
  it("asks which settings to put back on the device", () => {
    renderContent();

    expect(screen.getByText("Settings previously saved")).toBeVisible();
    expect(
      screen.getByText(
        "We found apps & settings saved during a previous update. Choose which one you want back on your Ledger Nano Gen5 after the update.",
      ),
    ).toBeVisible();
  });

  it("shows when the previous settings were saved", () => {
    renderContent();

    expect(screen.getByTestId("os-update-backup-selection-last-save")).toHaveTextContent(
      "Last save",
    );
    expect(screen.getByTestId("os-update-backup-selection-last-save")).toHaveTextContent(
      "September 12",
    );
  });

  it("keeps the current settings from the primary action only", async () => {
    const onCreateNew = jest.fn();
    const onUseExisting = jest.fn();
    const { user } = renderContent({ onCreateNew, onUseExisting });

    await user.click(screen.getByText("Keep current settings"));

    expect(onCreateNew).toHaveBeenCalledTimes(1);
    expect(onUseExisting).not.toHaveBeenCalled();
  });

  it("uses the previous settings from the secondary action only", async () => {
    const onCreateNew = jest.fn();
    const onUseExisting = jest.fn();
    const { user } = renderContent({ onCreateNew, onUseExisting });

    await user.click(screen.getByText("Use previous settings"));

    expect(onUseExisting).toHaveBeenCalledTimes(1);
    expect(onCreateNew).not.toHaveBeenCalled();
  });
});
