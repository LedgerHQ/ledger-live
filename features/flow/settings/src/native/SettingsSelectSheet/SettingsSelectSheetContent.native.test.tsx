import React from "react";
import type { NativeSyntheticEvent, TargetedEvent } from "react-native";
import { BottomSheetScrollView, SelectListSearch } from "@ledgerhq/lumen-ui-rnative";
import { act, render, screen } from "@testing-library/react-native";
import {
  getSettingsSelectSheetSizing,
  SettingsSelectSheetContent,
} from "./SettingsSelectSheetContent";

const OPTIONS = [
  { value: "en", label: "English" },
  { value: "fr", label: "Français" },
];

const SEARCH = { placeholder: "Search", emptyLabel: "No result" };

const focusEvent = { nativeEvent: { target: 1 } } as NativeSyntheticEvent<TargetedEvent>;

function renderContent(search?: typeof SEARCH) {
  return render(
    <SettingsSelectSheetContent
      title="Language"
      value="en"
      options={OPTIONS}
      search={search}
      onValueChange={jest.fn()}
    />,
  );
}

describe("SettingsSelectSheetContent", () => {
  it("keeps a searchable sheet at a fixed height so the keyboard never hides it", () => {
    expect(getSettingsSelectSheetSizing(true)).toEqual({ snapPoints: "fullWithOffset" });
  });

  it("sizes a sheet without search to its content, below the top of the screen", () => {
    expect(getSettingsSelectSheetSizing(false)).toEqual({
      enableDynamicSizing: true,
      maxDynamicContentSize: "fullWithOffset",
      contentHasBottomSpace: true,
    });
  });

  it("does not bounce a list that fits", () => {
    renderContent();

    expect(screen.UNSAFE_getByType(BottomSheetScrollView).props.alwaysBounceVertical).toBe(false);
  });

  it("keeps the search field out of the scrolling list", () => {
    renderContent(SEARCH);

    const list = screen.UNSAFE_getByType(BottomSheetScrollView);
    expect(list.findAllByType(SelectListSearch)).toHaveLength(0);
    expect(list.props.alwaysBounceVertical).toBe(false);
  });

  it("outlines the search field only while it is focused", () => {
    renderContent(SEARCH);
    const search = () => screen.UNSAFE_getByType(SelectListSearch);
    expect(search().props.containerStyle).toBeUndefined();

    act(() => search().props.onFocus(focusEvent));
    expect(search().props.containerStyle).toEqual({ borderColor: "#BBB0FF" });

    act(() => search().props.onBlur(focusEvent));
    expect(search().props.containerStyle).toBeUndefined();
  });
});
