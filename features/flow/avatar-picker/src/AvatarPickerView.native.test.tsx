import React from "react";
import { BottomSheetScrollView } from "@ledgerhq/lumen-ui-rnative";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { AvatarColorIdSchema, AvatarIconIdSchema } from "@domain/entity-avatar";
import { AvatarPickerView } from "./AvatarPickerView";
import type { AvatarPickerViewProps } from "./AvatarPickerView.types";

type BackPressHandler = () => boolean | null | undefined;

const mockBackPressHandlers: BackPressHandler[] = [];

jest.mock("react-native", () => ({
  ...jest.requireActual("react-native"),
  BackHandler: {
    addEventListener: (_event: string, handler: BackPressHandler) => {
      mockBackPressHandlers.push(handler);
      return {
        remove: () => mockBackPressHandlers.splice(mockBackPressHandlers.indexOf(handler), 1),
      };
    },
  },
}));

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
  it("requests the sheet to open", () => {
    render(<AvatarPickerView {...makeProps()} />);

    expect(screen.getByTestId("avatar-picker-sheet").props.accessibilityState.expanded).toBe(true);
  });

  it("forwards a dismissal while the picker is open", () => {
    const props = makeProps();
    render(<AvatarPickerView {...props} />);

    fireEvent.press(screen.getByTestId("avatar-picker-sheet-dismiss"));

    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it("ignores a late dismissal after the parent closes the picker", () => {
    const props = makeProps();
    const { rerender } = render(<AvatarPickerView {...props} />);
    const reportClose = screen.getByTestId("avatar-picker-sheet-dismiss").props.onPress;

    rerender(<AvatarPickerView {...props} isOpen={false} />);
    reportClose();

    expect(props.onClose).not.toHaveBeenCalled();
  });

  it("shows the title and the caption", () => {
    render(<AvatarPickerView {...makeProps()} />);

    expect(screen.UNSAFE_getByProps({ title: "Choose your icon" })).toBeTruthy();
    expect(screen.getByText("Icons designed by Susan Kare for Ledger")).toBeOnTheScreen();
  });

  it("marks the selected icon", () => {
    render(<AvatarPickerView {...makeProps()} />);

    expect(screen.getByTestId("avatar-picker-icon-user").props.accessibilityState.selected).toBe(
      true,
    );
    expect(screen.getByTestId("avatar-picker-icon-beer").props.accessibilityState.selected).toBe(
      false,
    );
  });

  it("names the options, the groups and the preview", () => {
    render(<AvatarPickerView {...makeProps()} />);

    expect(screen.getByLabelText("Person")).toBeOnTheScreen();
    expect(screen.getByLabelText("Beer mug")).toBeOnTheScreen();
    expect(screen.getByLabelText("Yellow")).toBeOnTheScreen();
    expect(screen.getByTestId("avatar-picker-icons").props.accessibilityLabel).toBe("Avatar icons");
    expect(screen.getByTestId("avatar-picker-colors").props.accessibilityLabel).toBe(
      "Avatar colours",
    );
    expect(screen.getByTestId("avatar-picker-preview").props.accessibilityLabel).toBe(
      "Avatar preview",
    );
  });

  it("scrolls when the options do not fit and keeps room for the footer", () => {
    render(<AvatarPickerView {...makeProps()} />);

    const scrollView = screen.UNSAFE_getByType(BottomSheetScrollView);

    expect(scrollView.props.contentContainerStyle).toEqual({ paddingBottom: 24 });
  });

  it("selects an icon and a colour", () => {
    const props = makeProps();
    render(<AvatarPickerView {...props} />);

    fireEvent.press(screen.getByTestId("avatar-picker-icon-beer"));
    fireEvent.press(screen.getByTestId("avatar-picker-color-yellow"));

    expect(props.onSelectIcon).toHaveBeenCalledWith("beer");
    expect(props.onSelectColor).toHaveBeenCalledWith("yellow");
  });

  it("applies", () => {
    const props = makeProps();
    render(<AvatarPickerView {...props} />);

    fireEvent.press(screen.getByTestId("avatar-picker-apply"));

    expect(props.onApply).toHaveBeenCalledTimes(1);
  });

  it("shows a spinner instead of the options while the catalogue loads", () => {
    render(<AvatarPickerView {...makeProps({ status: "loading", iconRows: [], colors: [] })} />);

    expect(screen.getByTestId("avatar-picker-spinner").props.accessibilityLabel).toBe(
      "Loading the icons",
    );
    expect(screen.queryByText("Loading the icons")).toBeNull();
    expect(screen.queryByTestId("avatar-picker-icons")).toBeNull();
    expect(screen.queryByTestId("avatar-picker-retry")).toBeNull();
  });

  it("offers to retry when the catalogue could not be loaded", () => {
    const props = makeProps({ status: "error", iconRows: [], colors: [] });
    render(<AvatarPickerView {...props} />);

    fireEvent.press(screen.getByText("Try again"));

    expect(screen.getByText("The icons could not be loaded")).toBeOnTheScreen();
    expect(props.onRetry).toHaveBeenCalledTimes(1);
  });

  it("does not apply until the catalogue is loaded", () => {
    render(<AvatarPickerView {...makeProps({ status: "loading", iconRows: [], colors: [] })} />);

    expect(screen.getByTestId("avatar-picker-apply")).toHaveProp("disabled", true);
  });

  describe("Android Back", () => {
    beforeEach(() => {
      mockBackPressHandlers.length = 0;
    });

    it("closes the picker and consumes the event while the sheet is open", () => {
      const props = makeProps();
      render(<AvatarPickerView {...props} />);

      const isConsumed = mockBackPressHandlers.at(-1)?.();

      expect(isConsumed).toBe(true);
      expect(props.onClose).toHaveBeenCalledTimes(1);
    });

    it("leaves Back to the app while the picker is closed", () => {
      render(<AvatarPickerView {...makeProps({ isOpen: false })} />);

      expect(mockBackPressHandlers).toHaveLength(0);
    });

    it("leaves Back to the app once the sheet is hidden", () => {
      render(<AvatarPickerView {...makeProps()} />);
      expect(mockBackPressHandlers).toHaveLength(1);

      fireEvent.press(screen.getByTestId("avatar-picker-sheet-hidden"));

      expect(mockBackPressHandlers).toHaveLength(0);
    });
  });
});
