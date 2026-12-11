import React from "react";
import { render, screen, waitFor, within } from "tests/testSetup";
import { SetupPreview } from "./SetupPreview";

jest.mock("@shared/lottie/web", () => ({
  Lottie: () => <div data-testid="lottie" />,
}));

function renderPreview() {
  const onClose = jest.fn();
  const { user } = render(<SetupPreview onClose={onClose} />);
  return { onClose, user };
}

async function finishIntro(user: ReturnType<typeof renderPreview>["user"]) {
  await user.click(screen.getByRole("button", { name: "Intro karaoke" }));
  for (let phrase = 1; phrase <= 3; phrase++)
    await user.click(screen.getByTestId("karaoke-advance"));
  await user.click(screen.getByTestId("device-onboarding-karaoke-action"));
}

describe("SetupPreview", () => {
  it("should show the counterfeit warning after the intro, then the Setup screen", async () => {
    const { user } = renderPreview();

    await finishIntro(user);

    expect(screen.getByTestId("counterfeit-warning-dialog")).toBeVisible();
    expect(screen.queryByTestId("device-onboarding-setup-stepper")).toBeNull();

    await user.click(screen.getByTestId("counterfeit-warning-continue-button"));

    expect(screen.getByTestId("device-onboarding-setup-stepper")).toBeVisible();
  });

  it("should go from the intro to the Setup screen with the counterfeit warning off", async () => {
    const { user } = renderPreview();
    await user.click(
      within(screen.getByRole("group", { name: "Counterfeit warning after the intro" })).getByRole(
        "button",
        { name: "Off" },
      ),
    );

    await finishIntro(user);

    expect(screen.queryByTestId("counterfeit-warning-dialog")).toBeNull();
    expect(screen.getByTestId("device-onboarding-setup-stepper")).toBeVisible();
  });

  it("should show the first of five stages of a Stax", () => {
    renderPreview();

    expect(screen.getByTestId("device-onboarding-setup-stepper")).toHaveTextContent(
      "Genuine & OS check",
    );
    expect(screen.getByTestId("device-onboarding-setup-stepper")).toHaveTextContent("1/5");
  });

  it("should leave the preview from its Close button and from the screen's close button", async () => {
    const { onClose, user } = renderPreview();

    const preview = screen.getByRole("dialog", { name: "Setup screen preview" });
    const controls = within(preview).getByRole("complementary");

    await user.click(within(controls).getByRole("button", { name: "Close" }));
    await user.click(screen.getByTestId("device-onboarding-setup-close"));

    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("should restore focus only after unmounting in StrictMode", async () => {
    const onCloseAutoFocus = jest.fn();
    const { unmount, user } = render(
      <SetupPreview onClose={jest.fn()} onCloseAutoFocus={onCloseAutoFocus} />,
      { reactStrictMode: true },
    );

    const preview = screen.getByRole("dialog", { name: "Setup screen preview" });
    await user.click(within(preview).getByRole("button", { name: "Set up choice" }));
    expect(onCloseAutoFocus).not.toHaveBeenCalled();

    unmount();

    await waitFor(() => expect(onCloseAutoFocus).toHaveBeenCalledTimes(1));
  });

  it("should open the info dialog from the card of a stage", async () => {
    const { user } = renderPreview();

    await user.click(screen.getByRole("button", { name: "Set up choice" }));
    await user.click(screen.getByRole("button", { name: "Set up or restore?" }));

    expect(screen.getByRole("dialog", { name: "Set up or restore?" })).toBeVisible();
  });

  it("should keep the info dialog closed while another dialog is on top", async () => {
    const { user } = renderPreview();
    await user.click(screen.getByRole("button", { name: "Set up choice" }));
    await user.click(
      within(screen.getByRole("group", { name: "Another dialog on top" })).getByRole("button", {
        name: "On",
      }),
    );

    await user.click(screen.getByRole("button", { name: "Set up or restore?" }));

    expect(screen.queryByRole("dialog", { name: "Set up or restore?" })).toBeNull();
  });

  it("should give the focus back to the info card when its dialog closes", async () => {
    const { user } = renderPreview();
    await user.click(screen.getByRole("button", { name: "Set up choice" }));
    const card = screen.getByRole("button", { name: "Set up or restore?" });
    await user.click(card);

    const infoDialog = screen.getByRole("dialog", { name: "Set up or restore?" });
    await user.click(within(infoDialog).getByRole("button", { name: "Close" }));

    await waitFor(() => expect(card).toHaveFocus());
  });

  it("should dismiss the info dialog before the preview when pressing Escape", async () => {
    const { onClose, user } = renderPreview();
    await user.click(screen.getByRole("button", { name: "Set up choice" }));
    await user.click(screen.getByRole("button", { name: "Set up or restore?" }));

    await user.keyboard("{Escape}");

    expect(screen.queryByRole("dialog", { name: "Set up or restore?" })).toBeNull();
    expect(screen.getByRole("dialog", { name: "Setup screen preview" })).toBeVisible();
    expect(onClose).not.toHaveBeenCalled();

    await user.keyboard("{Escape}");

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("should open the error dialog of a genuine check state and retry from it", async () => {
    const { user } = renderPreview();

    await user.click(screen.getByRole("button", { name: "Error, unknown" }));
    const dialog = screen.getByTestId("device-onboarding-setup-unknown-sheet");
    expect(within(dialog).getByText("Ledger Genuine Check error")).toBeVisible();

    await user.click(within(dialog).getByText("Try again"));

    expect(screen.queryByTestId("device-onboarding-setup-unknown-sheet")).toBeNull();
    expect(screen.getByTestId("device-onboarding-setup-stage-loading")).toBeVisible();
  });
});
