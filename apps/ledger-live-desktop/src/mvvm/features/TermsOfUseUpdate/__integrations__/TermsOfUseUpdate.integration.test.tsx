import React from "react";
import { act, render, screen, waitFor } from "tests/testSetup";
import { urls } from "~/config/urls";
import { openURL } from "~/renderer/linking";
import { isAcceptedTerms } from "~/renderer/terms";
import TermsOfUseUpdate from "..";
import {
  openTermsOfUseUpdateDialog,
  selectIsTermsOfUseUpdateDialogOpen,
} from "../termsOfUseUpdateDialog";

jest.mock("~/renderer/linking", () => ({
  openURL: jest.fn(),
}));

describe("TermsOfUseUpdate Integration", () => {
  beforeEach(() => {
    window.localStorage.clear();
    (openURL as jest.Mock).mockClear();
  });

  it("does not render a dialog while the dialog state is closed", () => {
    render(<TermsOfUseUpdate />);
    expect(screen.queryByTestId("terms-update-popup")).not.toBeInTheDocument();
  });

  it("renders title, intro, bullet points, agreement, Terms of Use link, and Continue CTA when opened", async () => {
    const { store } = render(<TermsOfUseUpdate />);

    act(() => {
      store.dispatch(openTermsOfUseUpdateDialog());
    });

    await waitFor(() => expect(screen.getByTestId("terms-update-popup")).toBeVisible());
    expect(screen.getByRole("heading", { name: "Terms of Use Update" })).toBeVisible();
    expect(screen.getByText(/updated our Ledger Wallet Terms of Use/i)).toBeVisible();
    expect(
      screen.getByText("Clarifying what services are available and how they work"),
    ).toBeVisible();
    expect(screen.getByText("Explaining how fees for Services work")).toBeVisible();
    expect(
      screen.getByText(
        "Improving our notification process to make sure that you are properly informed of any new changes to our Terms of Use",
      ),
    ).toBeVisible();
    expect(screen.getByText(/By clicking on "Continue" you agree/i)).toBeVisible();
    expect(screen.getByRole("link", { name: "Terms of Use" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Continue" })).toBeVisible();
  });

  it("opens the Terms of Use URL and keeps the dialog open when clicking the link", async () => {
    const { store, user } = render(<TermsOfUseUpdate />);

    act(() => {
      store.dispatch(openTermsOfUseUpdateDialog());
    });
    await waitFor(() => expect(screen.getByTestId("terms-update-popup")).toBeVisible());

    await user.click(screen.getByRole("link", { name: "Terms of Use" }));

    expect(openURL).toHaveBeenCalledWith(urls.terms);
    expect(selectIsTermsOfUseUpdateDialogOpen(store.getState())).toBe(true);
    expect(screen.getByTestId("terms-update-popup")).toBeVisible();
  });

  it("does not dismiss the dialog when pressing Escape", async () => {
    const { store, user } = render(<TermsOfUseUpdate />);

    act(() => {
      store.dispatch(openTermsOfUseUpdateDialog());
    });
    await waitFor(() => expect(screen.getByTestId("terms-update-popup")).toBeVisible());

    await user.keyboard("{Escape}");

    expect(selectIsTermsOfUseUpdateDialogOpen(store.getState())).toBe(true);
    expect(screen.getByTestId("terms-update-popup")).toBeVisible();
  });

  it("accepts the terms and closes the dialog when clicking Continue", async () => {
    const { store, user } = render(<TermsOfUseUpdate />);

    act(() => {
      store.dispatch(openTermsOfUseUpdateDialog());
    });
    await waitFor(() => expect(screen.getByTestId("terms-update-popup")).toBeVisible());
    expect(isAcceptedTerms()).toBe(false);

    await user.click(screen.getByRole("button", { name: "Continue" }));

    await waitFor(() => expect(screen.queryByTestId("terms-update-popup")).not.toBeInTheDocument());
    expect(selectIsTermsOfUseUpdateDialogOpen(store.getState())).toBe(false);
    expect(isAcceptedTerms()).toBe(true);
  });
});
