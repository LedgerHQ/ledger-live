import React from "react";
import { render, screen, waitFor, within } from "tests/testSetup";
import { t } from "~/renderer/i18n/init";
import { PREVIEW_COPY } from "./copy";
import { PREVIEW_MACHINE_STATES } from "./machineStates";
import { SetupPreview } from "./SetupPreview";

jest.mock("@shared/lottie/web", () => ({
  Lottie: () => <div data-testid="lottie" />,
}));

function renderPreview() {
  const onClose = jest.fn();
  const { user } = render(<SetupPreview onClose={onClose} />);
  return { onClose, user };
}

function previewStateLabel(value: string) {
  const state = PREVIEW_MACHINE_STATES.find(option => option.value === value);
  if (!state) throw new Error(`No preview state "${value}"`);
  return state.label;
}

const copy = {
  checksTitle: t("deviceOnboarding.setup.checks.title"),
  setupChoiceStage: previewStateLabel("deviceSetup.setupChoice"),
  setupChoiceCard: t("deviceOnboarding.setup.info.cards.setupChoice"),
  setupChoiceInfoTitle: t("deviceOnboarding.setup.info.setupChoice.title"),
};

describe("SetupPreview", () => {
  it("should show the first of five stages of a Stax", () => {
    renderPreview();

    expect(screen.getByTestId("device-onboarding-setup-stepper")).toHaveTextContent(
      copy.checksTitle,
    );
    expect(screen.getByTestId("device-onboarding-setup-stepper")).toHaveTextContent("1/5");
  });

  it("should leave the preview from its Close button and from the screen's close button", async () => {
    const { onClose, user } = renderPreview();

    const preview = screen.getByRole("dialog", { name: PREVIEW_COPY.title });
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

    const preview = screen.getByRole("dialog", { name: PREVIEW_COPY.title });
    await user.click(within(preview).getByRole("button", { name: copy.setupChoiceStage }));
    expect(onCloseAutoFocus).not.toHaveBeenCalled();

    unmount();

    await waitFor(() => expect(onCloseAutoFocus).toHaveBeenCalledTimes(1));
  });

  it("should open the info dialog from the card of a stage", async () => {
    const { user } = renderPreview();

    await user.click(screen.getByRole("button", { name: copy.setupChoiceStage }));
    await user.click(screen.getByRole("button", { name: copy.setupChoiceCard }));

    expect(screen.getByRole("dialog", { name: copy.setupChoiceInfoTitle })).toBeVisible();
  });

  it("should keep the info dialog closed while another dialog is on top", async () => {
    const { user } = renderPreview();
    await user.click(screen.getByRole("button", { name: copy.setupChoiceStage }));
    await user.click(screen.getByRole("button", { name: PREVIEW_COPY.on }));

    await user.click(screen.getByRole("button", { name: copy.setupChoiceCard }));

    expect(screen.queryByRole("dialog", { name: copy.setupChoiceInfoTitle })).toBeNull();
  });

  it("should give the focus back to the info card when its dialog closes", async () => {
    const { user } = renderPreview();
    await user.click(screen.getByRole("button", { name: copy.setupChoiceStage }));
    const card = screen.getByRole("button", { name: copy.setupChoiceCard });
    await user.click(card);

    const infoDialog = screen.getByRole("dialog", { name: copy.setupChoiceInfoTitle });
    await user.click(within(infoDialog).getByRole("button", { name: "Close" }));

    await waitFor(() => expect(card).toHaveFocus());
  });

  it("should dismiss the info dialog before the preview when pressing Escape", async () => {
    const { onClose, user } = renderPreview();
    await user.click(screen.getByRole("button", { name: copy.setupChoiceStage }));
    await user.click(screen.getByRole("button", { name: copy.setupChoiceCard }));

    await user.keyboard("{Escape}");

    expect(screen.queryByRole("dialog", { name: copy.setupChoiceInfoTitle })).toBeNull();
    expect(screen.getByRole("dialog", { name: PREVIEW_COPY.title })).toBeVisible();
    expect(onClose).not.toHaveBeenCalled();

    await user.keyboard("{Escape}");

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
