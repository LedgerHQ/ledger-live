import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { track, trackPage } from "@shared/analytics";
import { I18nTestProvider } from "@shared/i18n/testing";
import { recoverRestoreTestIds } from "../../testIds";
import { englishCopy } from "../../__tests__/englishCopy";
import { RecoverRestoreScreen } from "./RecoverRestore";

jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  track: jest.fn(),
  trackPage: jest.fn(),
}));

jest.mock("@ledgerhq/lumen-ui-react", () => {
  const lumen = jest.requireActual("@ledgerhq/lumen-ui-react");
  return new Proxy(lumen, {
    get: (target, name) =>
      name === "useTheme" ? () => ({ colorScheme: "light" }) : Reflect.get(target, name),
  });
});

const resources = { en: { translation: englishCopy } };
const copy = englishCopy.deviceOnboarding.recover.restore;

const trackedProps = {
  sourceFlow: "onboarding",
  source: "Onboarding - Restore",
  seedConfiguration: "recover_seed",
  deviceType: "stax",
  onboardingDeviceVersion: "1.8.0",
};

function renderScreen() {
  const onClose = jest.fn();
  const onContinue = jest.fn();
  render(
    <I18nTestProvider resources={resources}>
      <RecoverRestoreScreen
        deviceType="stax"
        deviceVersions={{ firmwareVersion: "1.8.0" }}
        onClose={onClose}
        onContinue={onContinue}
      />
    </I18nTestProvider>,
  );
  return { onClose, onContinue };
}

beforeEach(() => {
  jest.mocked(track).mockClear();
  jest.mocked(trackPage).mockClear();
});

describe("RecoverRestoreScreen (web)", () => {
  it("should show the title, the description, the two rows and the button", () => {
    renderScreen();

    expect(screen.getByTestId(recoverRestoreTestIds.screen)).toBeVisible();
    expect(screen.getByTestId(recoverRestoreTestIds.glow)).toBeInTheDocument();
    expect(screen.getByText(copy.title)).toBeVisible();
    expect(screen.getByText(copy.description)).toBeVisible();
    expect(screen.getByText(copy.identity)).toBeVisible();
    expect(screen.getByText(copy.phrase)).toBeVisible();
    expect(screen.getByTestId(recoverRestoreTestIds.continue)).toHaveTextContent(copy.cta);
    expect(screen.getByRole("button", { name: "Close" })).toBeVisible();
  });

  it("should send the page when it shows", () => {
    renderScreen();

    expect(trackPage).toHaveBeenCalledTimes(1);
    expect(trackPage).toHaveBeenCalledWith(
      { category: undefined, name: "Onboarding - Restore with Recover", props: trackedProps },
      expect.anything(),
    );
  });

  it("should track and call onContinue once per click", () => {
    const { onContinue } = renderScreen();

    fireEvent.click(screen.getByTestId(recoverRestoreTestIds.continue));

    expect(onContinue).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith("button_clicked", {
      button: "Continue to Ledger Recover",
      page: "Onboarding - Restore with Recover",
      ...trackedProps,
    });
  });

  it("should track and call onClose once per click", () => {
    const { onClose } = renderScreen();

    fireEvent.click(screen.getByTestId(recoverRestoreTestIds.close));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith("button_clicked", {
      button: "close",
      page: "Onboarding - Restore with Recover",
      ...trackedProps,
    });
  });
});
