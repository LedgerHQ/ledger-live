import React from "react";
import { BottomSheetHeader, BottomSheetScrollView } from "@ledgerhq/lumen-ui-rnative";
import { render, screen, userEvent } from "@testing-library/react-native";
import { AvatarColorIdSchema, AvatarIconIdSchema, defaultAvatar } from "@domain/entity-avatar";
import { QueuedBottomSheet } from "@shared/ui-queued-bottom-sheet";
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
  const { rerender } = render(<AvatarPickerView {...props} />);
  return { user, props, rerender, onSelectBeer, onSelectYellow };
}

describe("AvatarPickerView", () => {
  it("requests the sheet to open", () => {
    renderPicker();

    expect(screen.getByTestId("avatar-picker-sheet").props.accessibilityState.expanded).toBe(true);
  });

  it("forwards a dismissal while the picker is open", async () => {
    const { user, props } = renderPicker();

    await user.press(screen.getByTestId("avatar-picker-sheet-dismiss"));

    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it("ignores a late dismissal after the parent closes the picker", () => {
    const { props, rerender } = renderPicker();
    const reportClose = screen.UNSAFE_getByType(QueuedBottomSheet).props.onClose;

    rerender(<AvatarPickerView {...props} isOpen={false} />);
    reportClose();

    expect(props.onClose).not.toHaveBeenCalled();
  });

  it("shows the title and the caption", () => {
    renderPicker();

    expect(screen.UNSAFE_getByProps({ title: "Choose your icon" })).toBeTruthy();
    expect(screen.getByText("Icons designed by Susan Kare for Ledger")).toBeOnTheScreen();
  });

  it("updates the selected icon and colour without replacing the catalogue", () => {
    const { props, rerender } = renderPicker();
    expect(screen.getByRole("button", { name: "user", selected: true })).toBeVisible();
    expect(screen.getByRole("button", { name: "black", selected: true })).toBeVisible();

    rerender(
      <AvatarPickerView
        {...props}
        selected={{
          icon: AvatarIconIdSchema.parse("beer"),
          color: AvatarColorIdSchema.parse("yellow"),
        }}
      />,
    );

    expect(screen.getByRole("button", { name: "user", selected: false })).toBeVisible();
    expect(screen.getByRole("button", { name: "beer", selected: true })).toBeVisible();
    expect(screen.getByRole("button", { name: "black", selected: false })).toBeVisible();
    expect(screen.getByRole("button", { name: "yellow", selected: true })).toBeVisible();
  });

  it("names the groups and the preview", () => {
    renderPicker();

    expect(screen.getByTestId("avatar-picker-icons").props.accessibilityLabel).toBe("Avatar icons");
    expect(screen.getByTestId("avatar-picker-colors").props.accessibilityLabel).toBe(
      "Avatar colours",
    );
    expect(screen.getByTestId("avatar-picker-preview").props.accessibilityLabel).toBe(
      "Avatar preview",
    );
  });

  it("scrolls when the options do not fit and keeps room for the footer", () => {
    renderPicker();

    const scrollView = screen.UNSAFE_getByType(BottomSheetScrollView);

    expect(scrollView.props.contentContainerStyle).toEqual({ paddingBottom: 24 });
  });

  it("caps the height of the sheet so it stays below the status bar", () => {
    renderPicker();

    expect(screen.UNSAFE_getByType(QueuedBottomSheet).props.maxDynamicContentSize).toBe(
      "fullWithOffset",
    );
  });

  it("does not bounce when the options fit the visible area", () => {
    renderPicker();

    expect(screen.UNSAFE_getByType(BottomSheetScrollView).props.alwaysBounceVertical).toBe(false);
  });

  it("keeps the header in place while the options scroll", () => {
    renderPicker();

    expect(screen.UNSAFE_getByType(BottomSheetHeader).props.sticky).toBe(true);
  });

  it("selects an icon and a colour by their manifest ids", async () => {
    const { user, onSelectBeer, onSelectYellow } = renderPicker();

    await user.press(screen.getByRole("button", { name: "beer" }));
    await user.press(screen.getByRole("button", { name: "yellow" }));

    expect(onSelectBeer).toHaveBeenCalledTimes(1);
    expect(onSelectYellow).toHaveBeenCalledTimes(1);
  });

  it("applies", async () => {
    const { user, props } = renderPicker();

    await user.press(screen.getByRole("button", { name: "Apply" }));

    expect(props.onApply).toHaveBeenCalledTimes(1);
  });

  it("shows skeletons instead of the options while the catalogue loads", () => {
    renderPicker({ status: "loading", iconRows: [], colors: [] });

    expect(
      screen.getAllByTestId("avatar-picker-placeholder", { includeHiddenElements: true }),
    ).toHaveLength(18);
    expect(screen.queryByTestId("avatar-picker-icons")).toBeNull();
    expect(screen.queryByTestId("avatar-picker-colors")).toBeNull();
    expect(screen.queryByTestId("avatar-picker-error")).toBeNull();
  });

  it("keeps the title, the preview and the caption while the catalogue loads", () => {
    renderPicker({ status: "loading", iconRows: [], colors: [] });

    expect(screen.UNSAFE_getByProps({ title: "Choose your icon" })).toBeTruthy();
    expect(screen.getByTestId("avatar-picker-preview")).toBeOnTheScreen();
    expect(screen.getByText("Icons designed by Susan Kare for Ledger")).toBeOnTheScreen();
  });

  it("exposes a single busy progress indicator and hides the skeletons from assistive tech", () => {
    renderPicker({ status: "loading", iconRows: [], colors: [] });

    const loading = screen.getByTestId("avatar-picker-loading");

    expect(loading.props.accessibilityRole).toBe("progressbar");
    expect(loading.props.accessibilityLabel).toBe("Loading the icons");
    expect(loading.props.accessibilityState).toEqual({ busy: true });
    expect(screen.getAllByRole("progressbar")).toHaveLength(1);
    expect(screen.queryByText("Loading the icons")).toBeNull();
    expect(screen.queryByTestId("avatar-picker-placeholder")).toBeNull();
    expect(screen.queryByRole("button", { name: "beer" })).toBeNull();
  });

  it("shows one error banner and no caption when the catalogue could not be loaded", () => {
    renderPicker({ status: "error", iconRows: [], colors: [] });

    expect(screen.getAllByTestId("avatar-picker-error")).toHaveLength(1);
    expect(screen.getByText("The icons could not be loaded")).toBeOnTheScreen();
    expect(screen.getAllByRole("button", { name: "Try again" })).toHaveLength(1);
    expect(screen.queryByText("Icons designed by Susan Kare for Ledger")).toBeNull();
    expect(screen.queryByTestId("avatar-picker-icons")).toBeNull();
    expect(screen.queryByTestId("avatar-picker-loading")).toBeNull();
    expect(screen.UNSAFE_getByProps({ title: "Choose your icon" })).toBeTruthy();
    expect(screen.getByTestId("avatar-picker-preview")).toBeOnTheScreen();
  });

  it("retries from the banner", async () => {
    const { user, props } = renderPicker({ status: "error", iconRows: [], colors: [] });

    await user.press(screen.getByRole("button", { name: "Try again" }));

    expect(props.onRetry).toHaveBeenCalledTimes(1);
  });

  it("replaces the banner with the options and the caption once the catalogue is ready", () => {
    const { props, rerender } = renderPicker({ status: "error" });

    rerender(<AvatarPickerView {...props} status="loading" />);
    expect(screen.queryByTestId("avatar-picker-error")).toBeNull();
    expect(screen.getByTestId("avatar-picker-loading")).toBeOnTheScreen();

    rerender(<AvatarPickerView {...props} status="ready" />);

    expect(screen.queryByTestId("avatar-picker-error")).toBeNull();
    expect(screen.queryByTestId("avatar-picker-loading")).toBeNull();
    expect(screen.getByRole("button", { name: "beer" })).toBeOnTheScreen();
    expect(screen.getByText("Icons designed by Susan Kare for Ledger")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Apply" })).toBeEnabled();
  });

  it.each(["loading", "error"] as const)("disables Apply while the status is %s", status => {
    renderPicker({ status, iconRows: [], colors: [] });

    expect(screen.getByRole("button", { name: "Apply" })).toBeDisabled();
  });

  describe("Android Back", () => {
    beforeEach(() => {
      mockBackPressHandlers.length = 0;
    });

    it("closes the picker and consumes the event while the sheet is open", () => {
      const { props } = renderPicker();

      const isConsumed = mockBackPressHandlers.at(-1)?.();

      expect(isConsumed).toBe(true);
      expect(props.onClose).toHaveBeenCalledTimes(1);
    });

    it("leaves Back to the app while the picker is closed", () => {
      renderPicker({ isOpen: false });

      expect(mockBackPressHandlers).toHaveLength(0);
    });

    it("leaves Back to the app once the sheet is hidden", async () => {
      const { user } = renderPicker();
      expect(mockBackPressHandlers).toHaveLength(1);

      await user.press(screen.getByTestId("avatar-picker-sheet-hidden"));

      expect(mockBackPressHandlers).toHaveLength(0);
    });
  });
});
