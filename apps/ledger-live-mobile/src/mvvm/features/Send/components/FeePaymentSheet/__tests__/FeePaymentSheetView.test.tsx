import React from "react";
import { GlobalTooltipBottomSheet } from "@ledgerhq/lumen-ui-rnative";
import { fireEvent, render, screen, within } from "@tests/test-renderer";
import { FeePaymentSheetView } from "../FeePaymentSheetView";
import type { FeePaymentSheetViewModel } from "../types";

// The header reads its BottomSheet's context; the sheet itself is NetworkFeesRow's.
jest.mock("@ledgerhq/lumen-ui-rnative", () => {
  const RN = jest.requireActual<typeof import("react-native")>("react-native");
  return {
    ...jest.requireActual("@ledgerhq/lumen-ui-rnative"),
    BottomSheetHeader: ({ title }: { title: string }) => <RN.Text>{title}</RN.Text>,
  };
});

const onSelect = jest.fn();
const onConfirm = jest.fn();
const onLearnMore = jest.fn();

const viewModel: Omit<FeePaymentSheetViewModel, "onDismiss"> = {
  title: "Select fees payment",
  disclaimer: "Provider is a third-party energy provider that helps you save on transaction fees.",
  learnMoreLabel: "Learn more",
  onLearnMore,
  resourceLabels: {
    bandwidth: { label: "Bandwidth", description: "What bandwidth is" },
    energy: { label: "Energy", description: "What energy is" },
  },
  options: [
    {
      id: "sponsored",
      label: "Pay with Provider",
      paidInLabel: "Pay in USDT",
      fee: { value: "$3.22", secondaryValue: "3.22324 USDT", originalValue: "$4.12" },
      savings: "$0.90",
      selected: false,
      disabled: false,
      note: null,
      resources: null,
    },
    {
      id: "standard",
      label: "Regular transfer",
      paidInLabel: "Pay in TRX",
      fee: { value: "$4.12", secondaryValue: "2.32923 TRX", originalValue: null },
      savings: null,
      selected: true,
      disabled: false,
      note: null,
      resources: null,
    },
  ],
  confirmLabel: "Confirm",
  confirmDisabled: false,
  onSelect,
  onConfirm,
};

describe("FeePaymentSheetView", () => {
  beforeEach(() => jest.clearAllMocks());

  it("lists each option with what it is paid in and its own fee", () => {
    render(<FeePaymentSheetView {...viewModel} />);

    expect(screen.getByText("Select fees payment")).toBeOnTheScreen();
    expect(screen.getByTestId("send-fee-payment-option-sponsored")).toHaveTextContent(
      /Pay with Provider.*Pay in USDT.*\$4\.12.*\$3\.22.*3\.22324 USDT/,
    );
    expect(screen.getByTestId("send-fee-payment-option-standard")).toHaveTextContent(
      /Regular transfer.*Pay in TRX.*\$4\.12.*2\.32923 TRX/,
    );
    expect(screen.getByTestId("send-fee-payment-option-sponsored-original-fee")).toHaveTextContent(
      "$4.12",
    );
    expect(screen.queryByTestId("send-fee-payment-option-standard-original-fee")).toBeNull();
  });

  it("marks the picked option selected", () => {
    render(<FeePaymentSheetView {...viewModel} />);

    expect(screen.getByTestId("send-fee-payment-option-standard")).toBeSelected();
    expect(screen.getByTestId("send-fee-payment-option-sponsored")).not.toBeSelected();
  });

  it("hands a pressed option to the view model", () => {
    render(<FeePaymentSheetView {...viewModel} />);

    fireEvent.press(screen.getByTestId("send-fee-payment-option-sponsored"));

    expect(onSelect).toHaveBeenCalledWith("sponsored");
  });

  it("confirms the pick from Confirm", () => {
    render(<FeePaymentSheetView {...viewModel} />);

    fireEvent.press(screen.getByTestId("send-fee-payment-confirm"));

    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("opens the article from Learn more", () => {
    render(<FeePaymentSheetView {...viewModel} />);

    fireEvent.press(screen.getByTestId("send-fee-payment-learn-more"));

    expect(onLearnMore).toHaveBeenCalledTimes(1);
  });

  it("ends the disclaimer with Learn more", () => {
    render(<FeePaymentSheetView {...viewModel} />);

    expect(screen.getByTestId("send-fee-payment-disclaimer")).toHaveTextContent(
      "Provider is a third-party energy provider that helps you save on transaction fees. Learn more",
    );
  });

  it("disables an option that can't be paid, says why, and blocks Confirm", () => {
    const [sponsored, standard] = viewModel.options;
    render(
      <FeePaymentSheetView
        {...viewModel}
        options={[{ ...sponsored, disabled: true, note: "Not enough USDT" }, standard]}
        confirmDisabled
      />,
    );

    expect(screen.getByTestId("send-fee-payment-option-sponsored")).toBeDisabled();
    expect(screen.getByTestId("send-fee-payment-option-sponsored-note")).toHaveTextContent(
      "Not enough USDT",
    );
    expect(screen.getByTestId("send-fee-payment-confirm")).toBeDisabled();
  });

  it("shows the resources of the selected option only, explaining each without picking the option", () => {
    const resources = { bandwidth: "345", energy: "1,200" };
    render(
      <>
        <FeePaymentSheetView
          {...viewModel}
          options={viewModel.options.map(option => ({ ...option, resources }))}
        />
        <GlobalTooltipBottomSheet />
      </>,
    );

    const rows = within(screen.getByTestId("send-fee-payment-option-standard-resources"));
    expect(rows.getByTestId("send-fee-payment-resource-bandwidth")).toHaveTextContent(/345$/);
    expect(rows.getByTestId("send-fee-payment-resource-energy")).toHaveTextContent(/1,200$/);
    expect(screen.queryByTestId("send-fee-payment-option-sponsored-resources")).toBeNull();

    fireEvent.press(screen.getByTestId("send-fee-payment-resource-bandwidth-info"));
    expect(screen.getByText("What bandwidth is")).toBeOnTheScreen();
    fireEvent.press(screen.getByTestId("send-fee-payment-resource-energy-info"));
    expect(screen.getByText("What energy is")).toBeOnTheScreen();
    expect(onSelect).not.toHaveBeenCalled();
  });

  it("shows no fee on an option before a quote", () => {
    const [sponsored, standard] = viewModel.options;
    render(
      <FeePaymentSheetView
        {...viewModel}
        options={[
          { ...sponsored, fee: null },
          { ...standard, fee: null },
        ]}
      />,
    );

    expect(screen.queryByTestId("send-fee-payment-option-sponsored-fee")).toBeNull();
    expect(screen.queryByTestId("send-fee-payment-option-standard-fee")).toBeNull();
  });
});
