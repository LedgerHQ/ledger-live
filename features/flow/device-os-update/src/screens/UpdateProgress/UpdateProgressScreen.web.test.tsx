import React from "react";
import { render, screen } from "../../__tests__/render";
import { UpdateProgressScreen } from "./UpdateProgressScreen";

const UPDATING_DESCRIPTION =
  "Your Ledger Stax will restart automatically and you will be asked to unlock it with your PIN during installation. Stay on this screen until the update is complete.";

describe("UpdateProgressScreen", () => {
  it("shows the update index, the updating description and the progress", () => {
    render(
      <UpdateProgressScreen
        productName="Ledger Stax"
        progress={0.5}
        isRestoring={false}
        update={{ index: 2, count: 3 }}
      />,
    );

    expect(screen.getByText("Update 2/3")).toBeVisible();
    expect(screen.getByTestId("os-update-progress-screen")).toHaveTextContent(UPDATING_DESCRIPTION);
    expect(screen.getByTestId("os-update-progress-bar")).toHaveAttribute("value", "50");
  });

  it("shows the index as soon as there are two updates", () => {
    render(
      <UpdateProgressScreen
        productName="Ledger Stax"
        progress={0.2}
        isRestoring={false}
        update={{ index: 1, count: 2 }}
      />,
    );

    expect(screen.getByText("Update 1/2")).toBeVisible();
    expect(screen.getByTestId("os-update-why-updates-banner")).toHaveTextContent(
      /Why 2 updates\?.*Your device needs an earlier version of Ledger OS/,
    );
  });

  it.each([
    [0, 0],
    [1, 1],
  ])("shows no title for %s/%s update(s)", (index, count) => {
    render(
      <UpdateProgressScreen
        productName="Ledger Stax"
        progress={0.3}
        isRestoring={false}
        update={{ index, count }}
      />,
    );

    expect(screen.queryByText(/Update \d+\/\d+/)).toBeNull();
    expect(screen.getByTestId("os-update-progress-screen")).toHaveTextContent(UPDATING_DESCRIPTION);
    expect(screen.queryByTestId("os-update-why-updates-banner")).toBeNull();
    expect(screen.getByTestId("os-update-progress-bar")).toHaveAttribute("value", "30");
  });

  it("shows the restore title and description, without the update index, when restoring", () => {
    render(
      <UpdateProgressScreen
        productName="Ledger Stax"
        progress={0.1}
        isRestoring
        update={{ index: 2, count: 3 }}
      />,
    );

    expect(screen.getByText("Reinstalling your apps and settings...")).toBeVisible();
    expect(
      screen.getByText(
        "Almost done. Your language, lock screen picture and apps are being reinstalled on your Ledger Stax.",
      ),
    ).toBeVisible();
    expect(screen.getByText("Stay on this screen until the update is complete.")).toBeVisible();
    expect(screen.queryByText(/Update \d+\/\d+/)).toBeNull();
    expect(screen.queryByTestId("os-update-why-updates-banner")).toBeNull();
  });
});
