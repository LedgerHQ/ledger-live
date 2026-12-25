import React from "react";
import { Route, Routes, useLocation } from "react-router";
import { track, trackPage } from "@shared/analytics";
import { LinkingProvider } from "@shared/linking";
import { SettingsRoute } from "LLD/features/Settings";
import { urls } from "~/config/urls";
import { files } from "~/renderer/bridge";
import logger from "~/renderer/logger";
import { useHardReset, useSoftReset } from "~/renderer/reset";
import { render, screen, withFlagOverrides } from "tests/testSetup";

jest.mock("~/renderer/reset", () => ({
  ...jest.requireActual<object>("~/renderer/reset"),
  useSoftReset: jest.fn(),
  useHardReset: jest.fn(),
}));

jest.mock("@ledgerhq/live-common/bridge/react/index", () => {
  const { createElement } = jest.requireActual<typeof React>("react");
  return {
    ...jest.requireActual<object>("@ledgerhq/live-common/bridge/react/index"),
    SyncSkipUnderPriority: ({ priority }: Readonly<{ priority: number }>) =>
      createElement("span", { "data-testid": "sync-skip", "data-priority": priority }),
  };
});

jest.mock("~/renderer/modals/ResetFallbackModal", () => {
  const { createElement } = jest.requireActual<typeof React>("react");
  return {
    __esModule: true,
    default: ({ isOpened }: Readonly<{ isOpened: boolean }>) =>
      isOpened ? createElement("div", { "data-testid": "reset-fallback-modal" }) : null,
  };
});

function LocationProbe() {
  const { pathname } = useLocation();
  return <span data-testid="location">{pathname}</span>;
}

type FlagOverrides = Parameters<typeof withFlagOverrides>[0];

function renderHelp(flags: FlagOverrides = {}) {
  const openExternal = jest.fn();
  const rendered = render(
    <LinkingProvider config={{ openExternal }}>
      <Routes>
        <Route
          path="/settings/*"
          element={<SettingsRoute legacySettings={<span>Legacy settings</span>} />}
        />
      </Routes>
      <LocationProbe />
    </LinkingProvider>,
    {
      initialRoute: "/settings/help",
      initialState: withFlagOverrides({ newSettings: { enabled: true }, ...flags }),
    },
  );
  return { ...rendered, openExternal };
}

const softReset = jest.fn();
const hardReset = jest.fn();

beforeEach(() => {
  softReset.mockReset().mockResolvedValue(undefined);
  hardReset.mockReset().mockResolvedValue(undefined);
  jest.mocked(useSoftReset).mockReturnValue(softReset);
  jest.mocked(useHardReset).mockReturnValue(hardReset);
  jest.mocked(track).mockClear();
  jest.mocked(trackPage).mockClear();
  jest.mocked(files.openUserDataDirectory).mockClear();
  jest.spyOn(logger, "error").mockImplementation(() => undefined);
  jest.spyOn(logger, "critical").mockImplementation(() => undefined);
});

describe("Help page links", () => {
  it.each([
    ["no chatbot flag", {}, urls.faq],
    ["lldChatbotSupport", { lldChatbotSupport: { enabled: true } }, urls.chatbot],
    ["llmChatbotSupport", { llmChatbotSupport: { enabled: true } }, urls.chatbot],
  ])("opens the support page for %s", async (_, flags, expectedUrl) => {
    const { user, openExternal } = renderHelp(flags);

    await user.click(screen.getByTestId("settings-help-support"));

    expect(openExternal.mock.calls).toEqual([[expectedUrl]]);
  });

  it("opens the Academy and the status pages", async () => {
    const { user, openExternal } = renderHelp();

    await user.click(screen.getByTestId("settings-help-academy"));
    await user.click(screen.getByTestId("settings-help-status"));

    expect(openExternal.mock.calls).toEqual([
      [urls.helpModal.ledgerAcademy],
      [urls.helpModal.status],
    ]);
  });
});

describe("Help page actions", () => {
  it("opens the user data directory", async () => {
    const { user } = renderHelp();

    await user.click(screen.getByTestId("settings-help-viewUserData-button"));

    expect(files.openUserDataDirectory).toHaveBeenCalledTimes(1);
  });

  it("launches the onboarding", async () => {
    const { user } = renderHelp();

    await user.click(screen.getByTestId("settings-help-launchOnboarding-button"));

    expect(screen.getByTestId("location")).toHaveTextContent("/onboarding");
  });

  it("launches the lazy onboarding when the wallet flag asks for it", async () => {
    const { user } = renderHelp({
      lwdWallet40: { enabled: true, params: { lazyOnboarding: true } },
    });

    await user.click(screen.getByTestId("settings-help-launchOnboarding-button"));

    expect(screen.getByTestId("location")).toHaveTextContent("/onboarding/select-device");
  });

  it("opens the device onboarding connect screen when its flag is on", async () => {
    const { user } = renderHelp({
      deviceOnboarding: { enabled: true, params: { connectSeededDevice: true } },
    });

    await user.click(screen.getByTestId("settings-help-launchOnboarding-button"));

    expect(screen.getByTestId("location")).toHaveTextContent("/onboarding/device-onboarding");
  });
});

describe("Help page tracking", () => {
  const helpButton = (button: string) => ["button_clicked", { button, page: "Page Settings Help" }];

  it("sends the Help page view", () => {
    renderHelp();

    expect(trackPage).toHaveBeenCalledWith(
      expect.objectContaining({ category: "Settings", name: "Help" }),
      expect.anything(),
    );
  });

  it.each([
    ["settings-help-support", "ledger support"],
    ["settings-help-academy", "ledger academy"],
    ["settings-help-status", "ledger status"],
    ["settings-help-viewUserData-button", "view user data"],
  ])("sends the tracking plan button of %s", async (testID, button) => {
    const { user } = renderHelp();

    await user.click(screen.getByTestId(testID));

    expect(jest.mocked(track).mock.calls).toEqual([helpButton(button)]);
  });

  it.each([
    ["Save", "save logs"],
    ["Repair", "repair your device"],
  ])("sends the tracking plan button of the %s slot", async (name, button) => {
    const { user } = renderHelp();

    await user.click(screen.getByRole("button", { name }));

    expect(jest.mocked(track).mock.calls).toEqual([helpButton(button)]);
  });

  it("keeps the launch onboarding event, which the tracking plan does not replace", async () => {
    const { user } = renderHelp();

    await user.click(screen.getByTestId("settings-help-launchOnboarding-button"));

    expect(jest.mocked(track).mock.calls).toEqual([["Launch Onboarding from Settings"]]);
  });
});

describe.each([
  {
    title: "Clear cache",
    id: "clearCache",
    action: softReset,
    rowButton: "clear cache",
    modal: "Clear Cache",
    confirmButton: "confirm clear cache",
    cancelButton: "cancel clear cache",
  },
  {
    title: "Reset",
    id: "resetApp",
    action: hardReset,
    rowButton: "reset ledger wallet",
    modal: "Reset Ledger Wallet",
    confirmButton: "confirm reset",
    cancelButton: "cancel reset",
  },
])("Help page $title", ({ id, action, rowButton, modal, confirmButton, cancelButton }) => {
  it("runs only once the user confirms", async () => {
    const { user } = renderHelp();

    await user.click(screen.getByTestId(`settings-help-${id}-button`));
    expect(action).not.toHaveBeenCalled();

    await user.click(screen.getByTestId("settings-help-confirm-button"));

    expect(action).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId("reset-fallback-modal")).not.toBeInTheDocument();
  });

  it("does not run when the user cancels", async () => {
    const { user } = renderHelp();

    await user.click(screen.getByTestId(`settings-help-${id}-button`));
    await user.click(screen.getByTestId("settings-help-cancel-button"));

    expect(action).not.toHaveBeenCalled();
  });

  it("sends the row button, the modal page view, then the confirm button", async () => {
    const { user } = renderHelp();

    await user.click(screen.getByTestId(`settings-help-${id}-button`));

    expect(trackPage).toHaveBeenLastCalledWith(
      expect.objectContaining({ category: "Modal", name: modal }),
      expect.anything(),
    );

    await user.click(screen.getByTestId("settings-help-confirm-button"));

    expect(jest.mocked(track).mock.calls).toEqual([
      ["button_clicked", { button: rowButton, page: "Page Settings Help" }],
      ["button_clicked", { button: confirmButton, page: `Modal ${modal}` }],
    ]);
  });

  it("sends the cancel button of the modal", async () => {
    const { user } = renderHelp();

    await user.click(screen.getByTestId(`settings-help-${id}-button`));
    await user.click(screen.getByTestId("settings-help-cancel-button"));

    expect(jest.mocked(track).mock.calls.at(-1)).toEqual([
      "button_clicked",
      { button: cancelButton, page: `Modal ${modal}` },
    ]);
  });

  it("pauses the sync while the confirmation is open", async () => {
    const { user } = renderHelp();
    expect(screen.queryByTestId("sync-skip")).not.toBeInTheDocument();

    await user.click(screen.getByTestId(`settings-help-${id}-button`));
    expect(screen.getByTestId("sync-skip")).toHaveAttribute("data-priority", "999");

    await user.click(screen.getByTestId("settings-help-cancel-button"));
    expect(screen.queryByTestId("sync-skip")).not.toBeInTheDocument();
  });

  it("opens the manual fallback when it fails", async () => {
    action.mockRejectedValue(new Error("cannot delete"));
    const { user } = renderHelp();

    await user.click(screen.getByTestId(`settings-help-${id}-button`));
    await user.click(screen.getByTestId("settings-help-confirm-button"));

    expect(await screen.findByTestId("reset-fallback-modal")).toBeInTheDocument();
    expect(logger.error).toHaveBeenCalledTimes(1);
  });
});
