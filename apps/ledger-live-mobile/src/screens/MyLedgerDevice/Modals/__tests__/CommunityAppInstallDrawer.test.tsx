import React from "react";
import type { App } from "@ledgerhq/types-live";
import { render, screen } from "@tests/test-renderer";
import { track } from "@shared/analytics";
import CommunityAppInstallDrawer from "../CommunityAppInstallDrawer";

jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  track: jest.fn(),
}));

// oxlint-disable-next-line typescript/consistent-type-assertions
const cardano = { name: "Cardano ADA", version: "1.2.3", authorName: "Vacuumlabs" } as App;

describe("CommunityAppInstallDrawer", () => {
  it("is not shown without a community app to install", () => {
    render(<CommunityAppInstallDrawer app={null} onInstall={jest.fn()} onClose={jest.fn()} />);
    expect(screen.queryByTestId("manager-community-install-disclaimer")).toBeNull();
  });

  it("shows the disclaimer and installs on confirm", async () => {
    const onInstall = jest.fn();
    const { user } = render(
      <CommunityAppInstallDrawer app={cardano} onInstall={onInstall} onClose={jest.fn()} />,
    );

    expect(await screen.findByText("Community app")).toBeVisible();
    expect(
      screen.getByText(/Ledger does not develop, review, audit, endorse or maintain/),
    ).toBeVisible();

    await user.press(screen.getByTestId("community-install-confirm"));
    expect(onInstall).toHaveBeenCalled();
    expect(track).toHaveBeenCalledWith("button_clicked", {
      button: "Install app",
      page: "Community app disclaimer",
      appName: "Cardano ADA",
      appVersion: "1.2.3",
    });
  });

  it("cancels with Cancel", async () => {
    const onInstall = jest.fn();
    const onClose = jest.fn();
    const { user } = render(
      <CommunityAppInstallDrawer app={cardano} onInstall={onInstall} onClose={onClose} />,
    );

    await user.press(await screen.findByTestId("community-install-cancel"));
    expect(onClose).toHaveBeenCalled();
    expect(onInstall).not.toHaveBeenCalled();
  });
});
