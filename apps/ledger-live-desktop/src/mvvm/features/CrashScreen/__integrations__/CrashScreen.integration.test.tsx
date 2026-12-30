import React from "react";
import { render as renderWithoutProviders } from "@testing-library/react";
import { track, trackPage } from "@shared/analytics";
import { render, screen, waitFor } from "tests/testSetup";
import { urls } from "~/config/urls";
import { saveLogs } from "~/helpers/saveLogs";
import AppError from "~/renderer/AppError";
import { files } from "~/renderer/bridge";
import { LinkingProviderWrapper } from "~/renderer/components/LinkingProviderWrapper";
import { openURL } from "~/renderer/linking";
import { useHardReset } from "~/renderer/reset";
import { CrashScreen } from "LLD/features/CrashScreen";

jest.mock("~/renderer/logger", () => ({
  __esModule: true,
  default: { log: jest.fn(), critical: jest.fn(), onReduxAction: jest.fn() },
}));

jest.mock("~/helpers/saveLogs", () => ({
  saveLogs: jest.fn(() => Promise.resolve()),
}));

jest.mock("~/renderer/linking", () => ({
  openURL: jest.fn(),
}));

jest.mock("~/renderer/reset", () => ({
  ...jest.requireActual<object>("~/renderer/reset"),
  useHardReset: jest.fn(),
}));

class NotEnoughGas extends Error {
  name = "NotEnoughGas";
}

class OperatingSystemOutdated extends Error {
  name = "OperatingSystemOutdated";
}

const hardReset = jest.fn<Promise<void>, []>();
const crash = new Error("CrashTestRendering");

const openTechnicalDetails = (user: ReturnType<typeof render>["user"]) =>
  user.click(screen.getByText("Technical details"));

describe("CrashScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    hardReset.mockReset().mockResolvedValue(undefined);
    jest.mocked(useHardReset).mockReturnValue(hardReset);
  });

  it("should show a generic title and the support description when the error has no translation", () => {
    render(<CrashScreen error={crash} />);

    expect(screen.getByRole("heading", { name: "Something went wrong" })).toBeVisible();
    expect(
      screen.getByText(/Please check our support articles for possible solutions/),
    ).toBeVisible();
  });

  it("should show the error's own title when the error has a translation", () => {
    render(<CrashScreen error={new OperatingSystemOutdated()} />);

    expect(
      screen.getByRole("heading", { name: "Your Operating System version is outdated" }),
    ).toBeVisible();
  });

  it("should show the app version when the app crashes", () => {
    render(<CrashScreen error={crash} />);

    expect(screen.getByTestId("app-version")).toHaveTextContent("Ledger Wallet 2.0.0");
    expect(screen.getByTestId("app-version")).toBeVisible();
  });

  it("should hide the error stack until technical details are opened", () => {
    render(<CrashScreen error={crash} />);

    expect(screen.getByText(/Error: CrashTestRendering/)).not.toBeVisible();
  });

  it("should show the error stack when technical details are opened", async () => {
    const { user } = render(<CrashScreen error={crash} />);

    await openTechnicalDetails(user);

    expect(screen.getByText(/Error: CrashTestRendering/)).toBeVisible();
  });

  it("should open the crash troubleshooting article when the solutions button is clicked", async () => {
    const { user } = render(<CrashScreen error={crash} />);

    await user.click(screen.getByRole("button", { name: "Click here for possible solutions" }));

    expect(openURL).toHaveBeenCalledWith(urls.troubleshootingCrash);
  });

  it("should open the crash troubleshooting article in the user's language", async () => {
    const { user } = render(
      <LinkingProviderWrapper>
        <CrashScreen error={crash} />
      </LinkingProviderWrapper>,
      { initialState: { settingsLanguage: { language: "fr" } } },
    );

    await user.click(screen.getByRole("button", { name: "Click here for possible solutions" }));

    expect(openURL).toHaveBeenCalledWith("https://support.ledger.com/fr/article/360012598060-zd");
  });

  it("should hide the solutions button when the error has its own support link", () => {
    render(<CrashScreen error={new NotEnoughGas()} />);

    expect(
      screen.queryByRole("button", { name: "Click here for possible solutions" }),
    ).not.toBeInTheDocument();
  });

  it("should save the logs when the save logs button is clicked", async () => {
    const { user } = render(<CrashScreen error={crash} />);

    await user.click(screen.getByRole("button", { name: "Save logs" }));

    expect(track).toHaveBeenCalledWith("ExportLogs");
    await waitFor(() => expect(saveLogs).toHaveBeenCalledTimes(1));
  });

  it("should open the user data folder when the view user data button is clicked", async () => {
    const { user } = render(<CrashScreen error={crash} />);

    await user.click(screen.getByRole("button", { name: "View user data" }));

    expect(track).toHaveBeenCalledWith("View user data");
    expect(files.openUserDataDirectory).toHaveBeenCalledTimes(1);
  });

  it("should ask for confirmation when the reset button is clicked", async () => {
    const { user } = render(<CrashScreen error={crash} />);

    await user.click(screen.getByRole("button", { name: "Reset" }));

    expect(screen.getByRole("dialog", { name: "Reset Ledger Wallet" })).toBeVisible();
    expect(screen.getByText(/erase all settings and accounts on your computer/)).toBeVisible();
    expect(hardReset).not.toHaveBeenCalled();
    expect(trackPage).toHaveBeenCalledWith(
      expect.objectContaining({ category: "Modal", name: "HardReset" }),
      expect.anything(),
    );
  });

  it("should close the confirmation without resetting when cancel is clicked", async () => {
    const { user } = render(<CrashScreen error={crash} />);
    await user.click(screen.getByRole("button", { name: "Reset" }));

    await user.click(screen.getByRole("button", { name: "Cancel" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(hardReset).not.toHaveBeenCalled();
  });

  it("should reset the app and hide cancel while resetting when the reset is confirmed", async () => {
    hardReset.mockReturnValue(new Promise(() => {}));
    const { user } = render(<CrashScreen error={crash} />);
    await user.click(screen.getByRole("button", { name: "Reset" }));

    await user.click(screen.getByTestId("modal-confirm-button"));

    expect(hardReset).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("button", { name: "Cancel" })).not.toBeInTheDocument();
    expect(screen.getByTestId("modal-confirm-button")).toBeDisabled();
  });

  it("should let the user cancel again when the reset fails", async () => {
    hardReset.mockRejectedValue(new Error("reset failed"));
    const { user } = render(<CrashScreen error={crash} />);
    await user.click(screen.getByRole("button", { name: "Reset" }));

    await user.click(screen.getByTestId("modal-confirm-button"));

    expect(await screen.findByRole("button", { name: "Cancel" })).toBeVisible();
    expect(screen.getByTestId("modal-confirm-button")).toBeEnabled();
  });

  it("should hide only the reset button when it fails to render", () => {
    jest.mocked(useHardReset).mockImplementation(() => {
      throw new Error("reset unavailable");
    });

    render(<CrashScreen error={crash} />);

    expect(screen.queryByRole("button", { name: "Reset" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save logs" })).toBeVisible();
    expect(screen.getByRole("heading", { name: "Something went wrong" })).toBeVisible();
  });

  it("should hide the reset button when the app crashed before its store was created", () => {
    renderWithoutProviders(<AppError error={crash} />);

    expect(screen.getByRole("heading", { name: "Something went wrong" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Save logs" })).toBeVisible();
    expect(screen.queryByRole("button", { name: "Reset" })).not.toBeInTheDocument();
  });
});
