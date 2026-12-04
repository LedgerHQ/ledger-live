import React from "react";
import { BottomSheetScrollView, SelectListSearch } from "@ledgerhq/lumen-ui-rnative";
import { render, screen } from "@testing-library/react-native";
import { SettingsSelectSheetContent } from "./SettingsSelectSheetContent";

const OPTIONS = [
  { value: "en", label: "English" },
  { value: "fr", label: "Français" },
];

const SEARCH = { placeholder: "Search", emptyLabel: "No result" };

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
});
