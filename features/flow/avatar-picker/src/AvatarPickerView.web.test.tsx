import React from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AvatarColorIdSchema, AvatarIconIdSchema, defaultAvatar } from "@domain/entity-avatar";
import { AvatarPickerView } from "./AvatarPickerView";
import type { AvatarPickerViewProps } from "./AvatarPickerView.types";

function renderPicker(overrides: Partial<AvatarPickerViewProps> = {}) {
  const onSelectBeer = jest.fn();
  const onSelectYellow = jest.fn();
  const props: AvatarPickerViewProps = {
    isOpen: true,
    status: "ready",
    loadingLabel: "Loading the icons",
    errorLabel: "The icons could not be loaded",
    retryLabel: "Try again",
    title: "Choose your icon",
    caption: "Icons designed by Susan Kare for Ledger",
    applyLabel: "Apply",
    previewUrl: "https://cdn.test/black/user.png",
    previewAlt: "Avatar preview",
    iconsGroupLabel: "Avatar icons",
    colorsGroupLabel: "Avatar colours",
    selected: defaultAvatar,
    iconRows: [
      [
        { id: defaultAvatar.icon, url: "https://cdn.test/white/user.png", onSelect: jest.fn() },
        {
          id: AvatarIconIdSchema.parse("beer"),
          url: "https://cdn.test/white/beer.png",
          onSelect: onSelectBeer,
        },
      ],
    ],
    colors: [
      {
        id: defaultAvatar.color,
        url: "https://cdn.test/backgrounds/black.png",
        onSelect: jest.fn(),
      },
      {
        id: AvatarColorIdSchema.parse("yellow"),
        url: "https://cdn.test/backgrounds/yellow.png",
        onSelect: onSelectYellow,
      },
    ],
    onClose: jest.fn(),
    onApply: jest.fn(),
    onRetry: jest.fn(),
    ...overrides,
  };
  const user = userEvent.setup();
  const view = render(<AvatarPickerView {...props} />);
  return { user, props, onSelectBeer, onSelectYellow, ...view };
}

describe("AvatarPickerView", () => {
  it("renders nothing while closed", () => {
    renderPicker({ isOpen: false });

    expect(screen.queryByTestId("avatar-picker-dialog")).toBeNull();
    expect(screen.queryByText("Choose your icon")).toBeNull();
  });

  it("shows the title, the preview and the caption", () => {
    renderPicker();

    expect(screen.getByText("Choose your icon")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Avatar preview" })).toBeInTheDocument();
    expect(screen.getByText("Icons designed by Susan Kare for Ledger")).toBeInTheDocument();
  });

  it("groups the icons and the colours under their labels", () => {
    renderPicker();

    const icons = screen.getByRole("group", { name: "Avatar icons" });
    const colors = screen.getByRole("group", { name: "Avatar colours" });

    expect(
      within(icons)
        .getAllByRole("button")
        .map(button => button.getAttribute("aria-label")),
    ).toEqual(["user", "beer"]);
    expect(
      within(colors)
        .getAllByRole("button")
        .map(button => button.getAttribute("aria-label")),
    ).toEqual(["black", "yellow"]);
  });

  it("marks only the selected icon and colour as pressed", () => {
    renderPicker({
      selected: {
        icon: AvatarIconIdSchema.parse("beer"),
        color: AvatarColorIdSchema.parse("yellow"),
      },
    });

    expect(screen.getByRole("button", { name: "beer", pressed: true })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "yellow", pressed: true })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "user", pressed: false })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "black", pressed: false })).toBeInTheDocument();
  });

  it("selects an icon and a colour by their manifest ids", async () => {
    const { user, onSelectBeer, onSelectYellow } = renderPicker();

    await user.click(screen.getByRole("button", { name: "beer" }));
    await user.click(screen.getByRole("button", { name: "yellow" }));

    expect(onSelectBeer).toHaveBeenCalledTimes(1);
    expect(onSelectYellow).toHaveBeenCalledTimes(1);
  });

  it("selects with the keyboard", async () => {
    const { user, onSelectBeer, onSelectYellow } = renderPicker();

    screen.getByRole("button", { name: "beer" }).focus();
    await user.keyboard("{Enter}");
    screen.getByRole("button", { name: "yellow" }).focus();
    await user.keyboard(" ");

    expect(onSelectBeer).toHaveBeenCalledTimes(1);
    expect(onSelectYellow).toHaveBeenCalledTimes(1);
  });

  it("applies", async () => {
    const { user, props } = renderPicker();

    await user.click(screen.getByRole("button", { name: "Apply" }));

    expect(props.onApply).toHaveBeenCalledTimes(1);
  });

  it("shows skeletons instead of the options while the catalogue loads", () => {
    renderPicker({ status: "loading", iconRows: [], colors: [] });

    expect(screen.getAllByTestId("avatar-picker-placeholder")).toHaveLength(18);
    expect(screen.queryByRole("group")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("keeps the title, the preview and the caption while the catalogue loads", () => {
    renderPicker({ status: "loading", iconRows: [], colors: [] });

    expect(screen.getByText("Choose your icon")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Avatar preview" })).toBeInTheDocument();
    expect(screen.getByText("Icons designed by Susan Kare for Ledger")).toBeInTheDocument();
  });

  it("exposes a single busy progress indicator and hides the skeletons from assistive tech", () => {
    renderPicker({ status: "loading", iconRows: [], colors: [] });

    expect(screen.getAllByRole("progressbar")).toHaveLength(1);
    expect(screen.getByRole("progressbar", { name: "Loading the icons" })).toHaveAttribute(
      "aria-busy",
      "true",
    );
    expect(
      screen.getAllByTestId("avatar-picker-placeholder")[0]?.closest("[aria-hidden]"),
    ).toHaveAttribute("aria-hidden", "true");
    expect(screen.queryByRole("button", { name: "beer" })).toBeNull();
  });

  it("shows one error banner and no caption when the catalogue could not be loaded", () => {
    renderPicker({ status: "error", iconRows: [], colors: [] });

    expect(screen.getAllByRole("alert")).toHaveLength(1);
    expect(screen.getByRole("alert")).toHaveTextContent("The icons could not be loaded");
    expect(screen.getAllByRole("button", { name: "Try again" })).toHaveLength(1);
    expect(screen.queryByText("Icons designed by Susan Kare for Ledger")).toBeNull();
    expect(screen.queryByRole("group")).toBeNull();
    expect(screen.queryByRole("progressbar")).toBeNull();
    expect(screen.getByText("Choose your icon")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Avatar preview" })).toBeInTheDocument();
  });

  it("retries from the banner", async () => {
    const { user, props } = renderPicker({ status: "error", iconRows: [], colors: [] });

    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(props.onRetry).toHaveBeenCalledTimes(1);
  });

  it("replaces the banner with the options and the caption once the catalogue is ready", () => {
    const { props, rerender } = renderPicker({ status: "error" });

    rerender(<AvatarPickerView {...props} status="loading" />);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByRole("progressbar", { name: "Loading the icons" })).toBeInTheDocument();

    rerender(<AvatarPickerView {...props} status="ready" />);

    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByRole("progressbar")).toBeNull();
    expect(screen.getByRole("button", { name: "beer" })).toBeInTheDocument();
    expect(screen.getByText("Icons designed by Susan Kare for Ledger")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Apply" })).toBeEnabled();
  });

  it.each(["loading", "error"] as const)("disables Apply while the status is %s", status => {
    renderPicker({ status, iconRows: [], colors: [] });

    expect(screen.getByRole("button", { name: "Apply" })).toBeDisabled();
  });
});
