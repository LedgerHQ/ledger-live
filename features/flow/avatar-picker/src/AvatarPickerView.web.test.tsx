import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { AvatarColorIdSchema, AvatarIconIdSchema } from "@domain/entity-avatar";
import { AvatarPickerView } from "./AvatarPickerView";
import type { AvatarPickerViewProps } from "./AvatarPickerView.types";

function makeProps(overrides: Partial<AvatarPickerViewProps> = {}): AvatarPickerViewProps {
  return {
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
    iconRows: [
      [
        {
          id: AvatarIconIdSchema.parse("user"),
          label: "Person",
          url: "https://cdn.test/white/user.png",
          isSelected: true,
        },
        {
          id: AvatarIconIdSchema.parse("beer"),
          label: "Beer mug",
          url: "https://cdn.test/white/beer.png",
          isSelected: false,
        },
      ],
    ],
    colors: [
      {
        id: AvatarColorIdSchema.parse("black"),
        label: "Black",
        url: "https://cdn.test/backgrounds/black.png",
        isSelected: true,
      },
      {
        id: AvatarColorIdSchema.parse("yellow"),
        label: "Yellow",
        url: "https://cdn.test/backgrounds/yellow.png",
        isSelected: false,
      },
    ],
    onClose: jest.fn(),
    onSelectIcon: jest.fn(),
    onSelectColor: jest.fn(),
    onApply: jest.fn(),
    onRetry: jest.fn(),
    ...overrides,
  };
}

describe("AvatarPickerView", () => {
  it("renders nothing while closed", () => {
    render(<AvatarPickerView {...makeProps({ isOpen: false })} />);

    expect(screen.queryByTestId("avatar-picker-dialog")).toBeNull();
  });

  it("shows the title and the caption when open", () => {
    render(<AvatarPickerView {...makeProps()} />);

    expect(screen.getByText("Choose your icon")).toBeVisible();
    expect(screen.getByText("Icons designed by Susan Kare for Ledger")).toBeVisible();
  });

  it("marks the selected icon and colour", () => {
    render(<AvatarPickerView {...makeProps()} />);

    expect(screen.getByTestId("avatar-picker-icon-user")).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByTestId("avatar-picker-icon-beer")).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByTestId("avatar-picker-color-black")).toHaveAttribute("aria-pressed", "true");
  });

  it("names the options, the groups and the preview", () => {
    render(<AvatarPickerView {...makeProps()} />);

    expect(screen.getByRole("button", { name: "Person" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Beer mug" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Yellow" })).toBeVisible();
    expect(screen.getByRole("group", { name: "Avatar icons" })).toContainElement(
      screen.getByTestId("avatar-picker-icon-user"),
    );
    expect(screen.getByRole("group", { name: "Avatar colours" })).toContainElement(
      screen.getByTestId("avatar-picker-color-black"),
    );
    expect(screen.getByRole("img", { name: "Avatar preview" })).toBeVisible();
  });

  it("shows a pointer cursor on every icon and colour", () => {
    render(<AvatarPickerView {...makeProps()} />);

    expect(screen.getByTestId("avatar-picker-icon-beer")).toHaveClass("cursor-pointer");
    expect(screen.getByTestId("avatar-picker-color-yellow")).toHaveClass("cursor-pointer");
  });

  it("selects an icon and a colour", () => {
    const props = makeProps();
    render(<AvatarPickerView {...props} />);

    fireEvent.click(screen.getByTestId("avatar-picker-icon-beer"));
    fireEvent.click(screen.getByTestId("avatar-picker-color-yellow"));

    expect(props.onSelectIcon).toHaveBeenCalledWith("beer");
    expect(props.onSelectColor).toHaveBeenCalledWith("yellow");
  });

  it("applies", () => {
    const props = makeProps();
    render(<AvatarPickerView {...props} />);

    fireEvent.click(screen.getByTestId("avatar-picker-apply"));

    expect(props.onApply).toHaveBeenCalledTimes(1);
  });

  it("shows a spinner instead of the options while the catalogue loads", () => {
    render(<AvatarPickerView {...makeProps({ status: "loading", iconRows: [], colors: [] })} />);

    expect(screen.getByRole("status", { name: "Loading the icons" })).toBeVisible();
    expect(screen.queryByText("Loading the icons")).toBeNull();
    expect(screen.queryByTestId("avatar-picker-icon-user")).toBeNull();
    expect(screen.queryByTestId("avatar-picker-retry")).toBeNull();
  });

  it("offers to retry when the catalogue could not be loaded", () => {
    const props = makeProps({ status: "error", iconRows: [], colors: [] });
    render(<AvatarPickerView {...props} />);

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));

    expect(screen.getByText("The icons could not be loaded")).toBeVisible();
    expect(props.onRetry).toHaveBeenCalledTimes(1);
  });

  it("does not apply until the catalogue is loaded", () => {
    render(<AvatarPickerView {...makeProps({ status: "loading", iconRows: [], colors: [] })} />);

    expect(screen.getByTestId("avatar-picker-apply")).toBeDisabled();
  });
});
