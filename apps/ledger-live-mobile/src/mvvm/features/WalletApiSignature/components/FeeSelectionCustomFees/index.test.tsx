import React from "react";
import { render } from "@tests/test-renderer";
import type { FeeSelectionCustomFeesProps } from "./useFeeSelectionCustomFeesViewModel";
import { FeeSelectionCustomFees } from "./index";

const mockOnConfirm = jest.fn();
let mockIsConfirmDisabled = false;

jest.mock("./useFeeSelectionCustomFeesViewModel", () => ({
  useFeeSelectionCustomFeesViewModel: () => ({
    inputs: [],
    fiatLabel: null,
    fiatValue: null,
    isConfirmDisabled: mockIsConfirmDisabled,
    onInputChange: jest.fn(),
    onInputClear: jest.fn(),
    onConfirm: mockOnConfirm,
    hasCustomAssets: false,
    assetOptions: [],
    selectedAssetId: "",
    onAssetChange: jest.fn(),
    confirmLabel: "Confirm",
    suggestedLabel: "Suggested",
    payFeesInLabel: "Pay fees in",
  }),
}));

const formProps = {} as FeeSelectionCustomFeesProps;

describe("FeeSelectionCustomFees", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockIsConfirmDisabled = false;
  });

  it("hands its confirm action to the sheet footer instead of rendering it in the form", () => {
    const onConfirmChange = jest.fn();

    const { queryByTestId } = render(
      <FeeSelectionCustomFees {...formProps} onConfirmChange={onConfirmChange} />,
    );

    expect(queryByTestId("wallet-api-custom-fees-confirm")).toBeNull();
    expect(onConfirmChange).toHaveBeenLastCalledWith({
      label: "Confirm",
      isDisabled: false,
      onPress: mockOnConfirm,
    });
  });

  it("hands the confirm action again when it becomes disabled", () => {
    const onConfirmChange = jest.fn();
    const { rerender } = render(
      <FeeSelectionCustomFees {...formProps} onConfirmChange={onConfirmChange} />,
    );

    mockIsConfirmDisabled = true;
    rerender(<FeeSelectionCustomFees {...formProps} onConfirmChange={onConfirmChange} />);

    expect(onConfirmChange).toHaveBeenLastCalledWith(expect.objectContaining({ isDisabled: true }));
  });

  it("removes the confirm action from the footer once the form closes", () => {
    const onConfirmChange = jest.fn();
    const { unmount } = render(
      <FeeSelectionCustomFees {...formProps} onConfirmChange={onConfirmChange} />,
    );

    unmount();

    expect(onConfirmChange).toHaveBeenLastCalledWith(null);
  });
});
