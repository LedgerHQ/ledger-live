import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { I18nTestProvider } from "@shared/i18n/testing";
import { LinkingProvider } from "@shared/linking";
import {
  DEVICE_ONBOARDING_QA_ROUTE_PATH,
  DEVICE_ONBOARDING_SETUP_PREVIEW_ROUTE_PATH,
} from "../../../routes";
import { SetupPreviewRoute } from "./SetupPreviewRoute";

jest.mock("@shared/lottie/web", () => ({
  Lottie: () => <div data-testid="lottie" />,
}));

function renderRoute(from?: string) {
  render(
    <I18nTestProvider resources={{}}>
      <LinkingProvider config={{ openExternal: jest.fn() }}>
        <MemoryRouter
          initialEntries={[
            {
              pathname: DEVICE_ONBOARDING_SETUP_PREVIEW_ROUTE_PATH,
              state: from ? { from } : null,
            },
          ]}
        >
          <Routes>
            <Route path={DEVICE_ONBOARDING_QA_ROUTE_PATH} element={<p>Debug tool page</p>} />
            <Route path="/settings/developer" element={<p>Developer page</p>} />
            <Route
              path={DEVICE_ONBOARDING_SETUP_PREVIEW_ROUTE_PATH}
              element={<SetupPreviewRoute />}
            />
          </Routes>
        </MemoryRouter>
      </LinkingProvider>
    </I18nTestProvider>,
  );
}

describe("SetupPreviewRoute", () => {
  it("shows the Setup screen preview", () => {
    renderRoute();

    expect(screen.getByTestId("device-onboarding-qa-setup-preview")).toBeVisible();
  });

  it("goes back to the debug tool when the preview closes", () => {
    renderRoute();

    fireEvent.click(screen.getByRole("button", { name: "Close preview" }));

    expect(screen.getByText("Debug tool page")).toBeVisible();
  });

  it("goes back to the page the preview was opened from", () => {
    renderRoute("/settings/developer");

    fireEvent.click(screen.getByRole("button", { name: "Close preview" }));

    expect(screen.getByText("Developer page")).toBeVisible();
  });
});
