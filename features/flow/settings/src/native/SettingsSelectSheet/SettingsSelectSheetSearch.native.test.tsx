import React from "react";
import type { NativeSyntheticEvent, TargetedEvent } from "react-native";
import { SelectListSearch } from "@ledgerhq/lumen-ui-rnative";
import { act, render, screen } from "@testing-library/react-native";
import { SettingsSelectSheetSearch } from "./SettingsSelectSheetSearch";

const focusEvent = { nativeEvent: { target: 1 } } as NativeSyntheticEvent<TargetedEvent>;

const search = () => screen.UNSAFE_getByType(SelectListSearch);

describe("SettingsSelectSheetSearch", () => {
  it("outlines the search field only while it is focused", () => {
    render(<SettingsSelectSheetSearch placeholder="Search" />);
    expect(search().props.containerStyle).toBeUndefined();

    act(() => search().props.onFocus(focusEvent));
    expect(search().props.containerStyle).toEqual({ borderColor: "#BBB0FF" });

    act(() => search().props.onBlur(focusEvent));
    expect(search().props.containerStyle).toBeUndefined();
  });
});
