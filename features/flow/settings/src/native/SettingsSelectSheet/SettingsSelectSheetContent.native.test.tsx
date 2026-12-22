import React from "react";
import {
  BottomSheetScrollView,
  SelectListContent,
  SelectListSearch,
} from "@ledgerhq/lumen-ui-rnative";
import { render, screen } from "@testing-library/react-native";
import { SettingsSelectSheetContent } from "./SettingsSelectSheetContent";

const OPTIONS = [
  { value: "en", label: "English" },
  { value: "fr", label: "Français" },
];

const SEARCH = { placeholder: "Search", emptyLabel: "No result" };

function renderContent(search?: typeof SEARCH, testID?: string) {
  return render(
    <SettingsSelectSheetContent
      title="Language"
      value="en"
      options={OPTIONS}
      search={search}
      onValueChange={jest.fn()}
      testID={testID}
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

  it("names the header and the options after the testID when the list has no search", () => {
    renderContent(undefined, "sheet");

    expect(screen.getByTestId("sheet-header")).toBeVisible();
    expect(screen.getByTestId("sheet-options")).toBeVisible();
  });

  it("names the header, the search and the options after the testID", () => {
    renderContent(SEARCH, "sheet");

    expect(screen.getByTestId("sheet-header")).toBeVisible();
    expect(screen.getByTestId("sheet-search")).toBeVisible();
    expect(screen.getByTestId("sheet-options")).toBeVisible();
  });

  it("names each option after the testID and its value", () => {
    renderContent(SEARCH, "sheet");

    const { renderItem } = screen.UNSAFE_getByType(SelectListContent).props;
    expect(renderItem(OPTIONS[1]).props.testID).toBe("sheet-option-fr");
  });

  it("leaves the parts unnamed without a testID", () => {
    renderContent(SEARCH);

    expect(screen.queryByTestId("undefined-header")).toBeNull();
  });
});
