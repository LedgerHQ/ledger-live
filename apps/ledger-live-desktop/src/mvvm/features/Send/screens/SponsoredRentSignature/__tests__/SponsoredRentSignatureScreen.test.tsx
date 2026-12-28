/**
 * @jest-environment jsdom
 */
import React from "react";
import { render, screen } from "tests/testSetup";
import {
  useSponsoredRentSignatureViewModel,
  type SponsoredRentSignatureViewModel,
} from "../hooks/useSponsoredRentSignatureViewModel";
import { SponsoredRentSignatureScreen } from "../SponsoredRentSignatureScreen";

jest.mock("@ledgerhq/lumen-ui-react", () => {
  const actual = jest.requireActual("@ledgerhq/lumen-ui-react");
  return {
    ...actual,
    DialogBody: ({ children, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
      <div {...props}>{children}</div>
    ),
  };
});

jest.mock("../hooks/useSponsoredRentSignatureViewModel", () => ({
  useSponsoredRentSignatureViewModel: jest.fn(),
}));

// What the real DeviceAction hands its `Result` once the action has produced a payload.
let mockDeviceActionResult: Record<string, unknown>;
let mockIsSignatureRequested = false;

jest.mock("~/renderer/components/DeviceAction", () => ({
  __esModule: true,
  default: ({
    Result,
    renderDeviceSignatureRequested,
  }: {
    Result: React.ComponentType<Record<string, unknown>>;
    renderDeviceSignatureRequested: (args: {
      device: { deviceId: string; modelId: string; wired: boolean };
      request: unknown;
    }) => React.ReactNode;
  }) => (
    <div data-testid="device-action">
      {mockIsSignatureRequested ? (
        renderDeviceSignatureRequested({
          device: { deviceId: "device-id", modelId: "europa", wired: true },
          request: null,
        })
      ) : (
        <Result {...mockDeviceActionResult} />
      )}
    </div>
  ),
}));

const mockedUseSponsoredRentSignatureViewModel = jest.mocked(useSponsoredRentSignatureViewModel);

const craftingLabel = "Preparing energy rental";
const submittingLabel = "Submitting energy rental payment";

const viewModel: SponsoredRentSignatureViewModel = {
  isCrafting: false,
  craftingLabel,
  submittingLabel,
  providerName: "Provider",
  termsUrl: "https://provider.example/terms",
  onOpenTerms: jest.fn(),
  request: {
    account: { id: "acc_tron" },
    parentAccount: null,
    transaction: "0a02abcd",
    broadcast: false,
  } as SponsoredRentSignatureViewModel["request"],
  action: {} as SponsoredRentSignatureViewModel["action"],
  onResult: jest.fn(),
  signError: null,
  onRetrySign: jest.fn(),
  cancelLabel: "Cancel",
  onCancel: jest.fn(),
  deviceName: "Lily's Flex",
};

describe("SponsoredRentSignatureScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockDeviceActionResult = {};
    mockIsSignatureRequested = false;
    mockedUseSponsoredRentSignatureViewModel.mockReturnValue(viewModel);
  });

  it("shows the spinner with the submitting label once the rent payment is signed", () => {
    mockDeviceActionResult = {
      signedOperation: { operation: { id: "op-a" }, signature: "signed-tx-a" },
      device: { deviceId: "device-id" },
    };
    render(<SponsoredRentSignatureScreen />);

    expect(screen.getByTestId("device-action-loader")).toBeVisible();
    expect(screen.getByText(submittingLabel)).toBeVisible();
    expect(screen.queryByText(craftingLabel)).toBeNull();
  });

  it.each([
    ["no signedOperation key", { device: { deviceId: "device-id" } }],
    ["an undefined signedOperation", { signedOperation: undefined, device: {} }],
    ["a null signedOperation", { signedOperation: null, device: {} }],
  ])("renders no result before the payment is signed (%s)", (_label, result) => {
    mockDeviceActionResult = result;
    render(<SponsoredRentSignatureScreen />);

    expect(screen.getByTestId("device-action")).toBeVisible();
    expect(screen.queryByTestId("device-action-loader")).toBeNull();
    expect(screen.queryByText(submittingLabel)).toBeNull();
  });

  it("shows the crafting label instead of the device action while the rent payment is being crafted", () => {
    // A request is set too, so this proves crafting wins over the device action.
    mockedUseSponsoredRentSignatureViewModel.mockReturnValue({ ...viewModel, isCrafting: true });
    render(<SponsoredRentSignatureScreen />);

    expect(screen.getByTestId("device-action-loader")).toBeVisible();
    expect(screen.getByText(craftingLabel)).toBeVisible();
    expect(screen.queryByText(submittingLabel)).toBeNull();
    expect(screen.queryByTestId("device-action")).toBeNull();
  });

  it("tells the user that signing accepts the provider's terms, and opens them", async () => {
    const { user } = render(<SponsoredRentSignatureScreen />);

    expect(screen.getByTestId("send-sponsored-rent-signature-terms")).toHaveTextContent(
      "By signing this transaction, you agree to Provider's Terms and Conditions.",
    );
    const link = screen.getByRole("link", { name: "Terms and Conditions" });
    expect(link).toHaveAttribute("href", "https://provider.example/terms");
    await user.click(link);
    expect(viewModel.onOpenTerms).toHaveBeenCalledTimes(1);
  });

  it("asks to approve the network fees sponsoring on the named device", () => {
    mockIsSignatureRequested = true;
    render(<SponsoredRentSignatureScreen />);

    expect(screen.getByTestId("send-signature-title")).toHaveTextContent(
      "Approve network fees sponsoring",
    );
    expect(
      screen.getByText("Follow the instructions displayed on your Secure Screen."),
    ).toBeVisible();
    expect(screen.getByText("Lily's Flex")).toBeVisible();
  });

  it.each([
    ["without a provider's terms", { termsUrl: null }],
    ["once signing failed", { signError: new Error("refused") }],
  ])("shows no terms notice %s", (_label, overrides) => {
    mockedUseSponsoredRentSignatureViewModel.mockReturnValue({ ...viewModel, ...overrides });
    render(<SponsoredRentSignatureScreen />);

    expect(screen.queryByTestId("send-sponsored-rent-signature-terms")).toBeNull();
  });
});
