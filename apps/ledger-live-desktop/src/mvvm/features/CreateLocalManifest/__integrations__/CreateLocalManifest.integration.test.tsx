import React, { useState, type ReactNode } from "react";
import { RemoteLiveAppProvider } from "@ledgerhq/live-common/platform/providers/RemoteLiveAppProvider/index";
import { INITIAL_PLATFORM_STATE } from "@ledgerhq/live-common/wallet-api/constants";
import { LocalLiveAppProvider } from "@ledgerhq/live-common/wallet-api/LocalLiveAppProvider/index";
import type { DiscoverDB } from "@ledgerhq/live-common/wallet-api/types";
import { render, screen, waitFor } from "tests/testSetup";
import CreateLocalManifest from "..";

const SAVED_APP_ID = "saved-app-id";

function Providers({ children }: Readonly<{ children: ReactNode }>) {
  const [db, setDb] = useState<DiscoverDB>(INITIAL_PLATFORM_STATE);
  return (
    <RemoteLiveAppProvider
      parameters={{
        allowExperimentalApps: false,
        allowDebugApps: false,
        platform: "desktop",
        llVersion: "2.0.0",
        lang: "en",
      }}
      updateFrequency={999999}
    >
      <LocalLiveAppProvider db={[db.localLiveApp, setDb, true]}>
        {children}
        <ul>
          {db.localLiveApp.map(app => (
            <li key={app.id} data-testid={SAVED_APP_ID}>
              {app.name}
            </li>
          ))}
        </ul>
      </LocalLiveAppProvider>
    </RemoteLiveAppProvider>
  );
}

function renderDialog(isOpen = true, onClose = jest.fn()) {
  return {
    onClose,
    ...render(
      <Providers>
        <CreateLocalManifest isOpen={isOpen} onClose={onClose} />
      </Providers>,
    ),
  };
}

describe("CreateLocalManifest", () => {
  it("renders nothing when closed", () => {
    renderDialog(false);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("shows the manifest form with a valid default manifest", async () => {
    renderDialog();

    expect(await screen.findByRole("dialog", { name: "Create a local app" })).toBeVisible();
    expect(screen.getByTestId("create-local-manifest")).toBeEnabled();
  });

  it("disables creation when a required field is emptied", async () => {
    const { user } = renderDialog();

    await user.clear(await screen.findByTestId("create-local-manifest-field-name"));

    expect(screen.getByTestId("create-local-manifest")).toBeDisabled();
  });

  it("saves the manifest and closes", async () => {
    const { user, onClose } = renderDialog();

    await user.click(await screen.findByTestId("create-local-manifest"));

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(screen.getByTestId(SAVED_APP_ID)).toHaveTextContent("ReplaceAppName");
  });

  it("adds and removes a network", async () => {
    const { user } = renderDialog();

    await user.click(await screen.findByRole("button", { name: "Add a new network" }));
    expect(screen.getByText("networks 2")).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Remove last network" }));
    expect(screen.queryByText("networks 2")).not.toBeInTheDocument();
  });
});

describe("CreateLocalManifest with a trigger", () => {
  it("opens from its trigger and closes after saving", async () => {
    const { user } = render(
      <Providers>
        <CreateLocalManifest trigger={<button type="button">Open form</button>} />
      </Providers>,
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Open form" }));
    await user.click(await screen.findByTestId("create-local-manifest"));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(screen.getByTestId(SAVED_APP_ID)).toBeVisible();
  });
});
