import React from "react";
import { render } from "@testing-library/react-native";
import type { QueuedBottomSheetProps } from "@shared/ui-queued-bottom-sheet";
import { AvatarPickerView } from "./AvatarPickerView";
import type { AvatarPickerViewProps } from "./AvatarPickerView.types";

let mockSheetProps: QueuedBottomSheetProps | undefined;

jest.mock("@shared/ui-queued-bottom-sheet", () => ({
  ...jest.requireActual("@shared/ui-queued-bottom-sheet/testing/module-mock"),
  QueuedBottomSheet: (props: QueuedBottomSheetProps) => {
    mockSheetProps = props;
    return null;
  },
}));

function makeProps(overrides: Partial<AvatarPickerViewProps> = {}): AvatarPickerViewProps {
  return {
    isOpen: true,
    status: "ready",
    loadingLabel: "Loading",
    errorLabel: "Error",
    retryLabel: "Retry",
    title: "Choose your icon",
    caption: "Caption",
    applyLabel: "Apply",
    previewUrl: "https://cdn.test/black/user.png",
    previewAlt: "Avatar preview",
    iconsGroupLabel: "Avatar icons",
    colorsGroupLabel: "Avatar colours",
    iconRows: [],
    colors: [],
    onClose: jest.fn(),
    onSelectIcon: jest.fn(),
    onSelectColor: jest.fn(),
    onApply: jest.fn(),
    onRetry: jest.fn(),
    ...overrides,
  };
}

describe("AvatarPickerView close reports", () => {
  it("forwards a close made while the picker is requested open", () => {
    const props = makeProps();
    render(<AvatarPickerView {...props} />);

    mockSheetProps?.onClose?.();

    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it("does not forward the close the sheet reports once the picker is no longer open", () => {
    const props = makeProps();
    const { rerender } = render(<AvatarPickerView {...props} />);
    const reportClose = mockSheetProps?.onClose;

    rerender(<AvatarPickerView {...props} isOpen={false} />);
    reportClose?.();

    expect(props.onClose).not.toHaveBeenCalled();
  });
});
