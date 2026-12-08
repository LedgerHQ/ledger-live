import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SettingsPortProvider } from "@features/flow-settings";
import { TrackScreen } from "@shared/analytics-react";
import { I18nWrapper } from "./__tests__/i18nWrapper";
import { createFakeLinking } from "./__tests__/fakeLinking";
import { createFakeSecurityPort } from "./__tests__/fakeSecurityPort";
import { Security } from "./Security";
import { SECURITY_URLS } from "./urls";

jest.mock("@shared/analytics", () => ({ track: jest.fn() }));
jest.mock("@shared/analytics-react", () => ({ TrackScreen: jest.fn(() => null) }));

function renderSecurity(initial?: Parameters<typeof createFakeSecurityPort>[0]) {
  const fake = createFakeSecurityPort(initial);
  const { openExternal, LinkingWrapper } = createFakeLinking();
  render(
    <I18nWrapper>
      <LinkingWrapper>
        <SettingsPortProvider value={fake.port}>
          <Security testID="settings-security" />
        </SettingsPortProvider>
      </LinkingWrapper>
    </I18nWrapper>,
  );
  return { ...fake, openExternal };
}

describe("Security", () => {
  it("tracks the Security page", () => {
    renderSecurity();

    expect(jest.mocked(TrackScreen)).toHaveBeenCalledWith(
      { category: "Settings", name: "Security" },
      undefined,
    );
  });

  it("shows hide balance, Password and MEV protection with their descriptions", () => {
    renderSecurity();

    expect(screen.getByText("Hide balance")).toBeVisible();
    expect(screen.getByText("Password")).toBeVisible();
    expect(screen.getByText("Set a password to open the app.")).toBeVisible();
    expect(screen.getByText("MEV protection")).toBeVisible();
    expect(screen.queryByText("Auto-lock")).not.toBeInTheDocument();
  });

  it("shows Auto-lock and Change password when a password is set", () => {
    renderSecurity({ passwordSet: true });

    expect(screen.getByText("Auto-lock")).toBeVisible();
    expect(screen.getByRole("button", { name: "Change" })).toBeVisible();
  });

  it("shows a toggle for hide balance, Password and MEV protection", () => {
    renderSecurity();

    expect(screen.getByTestId("setting-hideBalance-toggle")).toHaveAttribute(
      "aria-label",
      "Hide balance",
    );
    expect(screen.getByTestId("setting-appLock-toggle")).toHaveAttribute("aria-label", "Password");
    expect(screen.getByTestId("setting-mevProtection-toggle")).toHaveAttribute(
      "aria-label",
      "MEV protection",
    );
  });

  it("opens Change password from the Change button, without asking the app", async () => {
    const user = userEvent.setup();
    const { requestAppLock } = renderSecurity({ passwordSet: true });

    await user.click(screen.getByRole("button", { name: "Change" }));

    expect(screen.getByText("Enter your current password.")).toBeVisible();
    expect(requestAppLock).not.toHaveBeenCalled();
  });

  it("opens the MEV protection page from Learn more", async () => {
    const user = userEvent.setup();
    const { openExternal } = renderSecurity();

    await user.click(screen.getByRole("button", { name: "Learn more" }));

    expect(openExternal.mock.calls).toEqual([[SECURITY_URLS.mevProtection]]);
  });
});
