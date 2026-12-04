import React from "react";
import { fireEvent, render, screen } from "../../__tests__/render";
import { WhatsNewScreen } from "./WhatsNewScreen";

const setup = (notes: string | null = "## Ledger Recover\n\nAn **optional** service.") => {
  const onStart = jest.fn();
  const onClose = jest.fn();
  const onOpenReleaseNotes = jest.fn();
  const utils = render(
    <WhatsNewScreen
      name="5.4.3-il3"
      version="5.4.3"
      notes={notes}
      onOpenReleaseNotes={onOpenReleaseNotes}
      onStart={onStart}
      onClose={onClose}
    />,
  );
  return { ...utils, onStart, onClose, onOpenReleaseNotes };
};

describe("WhatsNewScreen", () => {
  it("shows the product name, the version, the banner and the title", () => {
    setup();

    expect(screen.getByText("LedgerOS™")).toBeVisible();
    expect(screen.getByText("Version 5.4.3-il3")).toBeVisible();
    expect(screen.getByText(/Ensure your 24 words Secret Recovery Phrase/)).toBeVisible();
    expect(screen.getByText("What’s in this OS update?")).toBeVisible();
  });

  it("is named after the product name and the version", () => {
    setup();

    expect(screen.getByTestId("os-update-whats-new-screen")).toHaveAccessibleName(
      "LedgerOS™ Version 5.4.3-il3",
    );
  });

  it("renders the notes with the markdown renderer of the app", () => {
    const { ports } = setup();

    expect(ports.renderReleaseNotes).toHaveBeenCalledWith(
      "## Ledger Recover\n\nAn **optional** service.",
    );
  });

  it("renders without notes", () => {
    setup(null);

    expect(screen.getByText("What’s in this OS update?")).toBeVisible();
  });

  it("calls onStart when clicking Start update", async () => {
    const { user, onStart } = setup();

    await user.click(screen.getByText("Start update"));

    expect(onStart).toHaveBeenCalledTimes(1);
  });

  it("calls onOpenReleaseNotes when clicking the release notes link", async () => {
    const { user, onOpenReleaseNotes } = setup();

    await user.click(screen.getByText("See full release notes"));

    expect(onOpenReleaseNotes).toHaveBeenCalledTimes(1);
  });

  it("calls onClose once when clicking the close button", async () => {
    const { user, onClose } = setup();

    await user.click(screen.getByRole("button", { name: "Close" }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("is a modal", () => {
    setup();

    expect(screen.getByTestId("os-update-whats-new-screen")).toHaveAttribute(
      "data-height",
      "fixed",
    );
  });
});
