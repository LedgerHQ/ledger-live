import React from "react";
import { render, screen, withFlagOverrides } from "@tests/test-renderer";
import DeviceAction from "./index";
import { HOOKS_TRACKING_LOCATIONS } from "~/analytics/hooks/variables";
import { DeviceDeprecationRules } from "@ledgerhq/live-common/hw/connectApp";
import { Device, DeviceModelId } from "@ledgerhq/types-devices";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
const nanoS: Device = {
  modelId: DeviceModelId.nanoS,
  deviceId: "nanoS",
  wired: true,
};

const ethereumCurrency = getCryptoCurrencyById("ethereum");
const ETH_ACCOUNT = genAccount("ethereum-1", {
  currency: ethereumCurrency,
});

describe("DeviceAction - Deprecation", () => {
  it("should render deprecation warning and deprecation clear signing warning", async () => {
    const mockOnContinue = jest.fn();
    const deviceDeprecationRules: DeviceDeprecationRules = {
      modelId: DeviceModelId.nanoS,
      warningScreenVisible: true,
      clearSigningScreenVisible: true,
      warningScreenRules: {
        exception: [],
        deprecatedFlow: ["send", "receive"],
      },
      errorScreenVisible: false,
      errorScreenRules: {
        exception: [],
        deprecatedFlow: ["send", "receive"],
      },
      clearSigningScreenRules: {
        exception: [],
        deprecatedFlow: ["send", "receive"],
      },
      date: new Date("2023-12-31"),
      onContinue: mockOnContinue,
    };

    const mockAction = {
      useHook: jest.fn(() => ({
        deviceDeprecationRules,
      })),
      mapResult: jest.fn(),
    };

    const { user } = render(
      <DeviceAction
        action={mockAction}
        request={{ account: ETH_ACCOUNT }}
        device={nanoS}
        location={HOOKS_TRACKING_LOCATIONS.receiveFlow}
      />,
    );

    expect(
      screen.getByText(
        "As of 12/31/2023, Ethereum support on Ledger Nano S™ via Ledger Wallet™ will end",
      ),
    ).toBeVisible();
    expect(screen.getByText("Continue")).toBeVisible();

    const continueButton = screen.getByTestId("enabled-warning-deprecation-continue");
    await user.press(continueButton);

    expect(screen.getByText("Ledger Nano S™ can not Clear Sign this transaction")).toBeVisible();
    expect(screen.getByText("Proceed at your own risk")).toBeVisible();

    await user.press(continueButton);
    expect(mockOnContinue).toHaveBeenCalled();
  });

  it("should render deprecation warning only", async () => {
    const mockOnContinue = jest.fn();
    const deviceDeprecationRules: DeviceDeprecationRules = {
      modelId: DeviceModelId.nanoS,
      warningScreenVisible: true,
      clearSigningScreenVisible: false,
      warningScreenRules: {
        exception: [],
        deprecatedFlow: ["send", "receive"],
      },
      errorScreenVisible: false,
      errorScreenRules: {
        exception: [],
        deprecatedFlow: ["send", "receive"],
      },
      clearSigningScreenRules: {
        exception: [],
        deprecatedFlow: ["send", "receive"],
      },
      date: new Date("2023-12-31"),
      onContinue: mockOnContinue,
    };

    const mockAction = {
      useHook: jest.fn(() => ({
        deviceDeprecationRules,
      })),
      mapResult: jest.fn(),
    };

    const { user } = render(
      <DeviceAction
        action={mockAction}
        request={{ account: ETH_ACCOUNT }}
        device={nanoS}
        location={HOOKS_TRACKING_LOCATIONS.receiveFlow}
      />,
    );

    expect(
      screen.getByText(
        "As of 12/31/2023, Ethereum support on Ledger Nano S™ via Ledger Wallet™ will end",
      ),
    ).toBeVisible();
    expect(screen.getByText("Continue")).toBeVisible();

    const continueButton = screen.getByTestId("enabled-warning-deprecation-continue");
    await user.press(continueButton);
    expect(mockOnContinue).toHaveBeenCalled();
  });

  it("should render deprecation clear signing warning only", async () => {
    const mockOnContinue = jest.fn();
    const deviceDeprecationRules: DeviceDeprecationRules = {
      modelId: DeviceModelId.nanoS,
      warningScreenVisible: false,
      clearSigningScreenVisible: true,
      warningScreenRules: {
        exception: [],
        deprecatedFlow: ["send", "receive"],
      },
      errorScreenVisible: false,
      errorScreenRules: {
        exception: [],
        deprecatedFlow: ["send", "receive"],
      },
      clearSigningScreenRules: {
        exception: [],
        deprecatedFlow: ["send", "receive"],
      },
      date: new Date("2023-12-31"),
      onContinue: mockOnContinue,
    };

    const mockAction = {
      useHook: jest.fn(() => ({
        deviceDeprecationRules,
      })),
      mapResult: jest.fn(),
    };

    const { user } = render(
      <DeviceAction
        action={mockAction}
        request={{ account: ETH_ACCOUNT }}
        device={nanoS}
        location={HOOKS_TRACKING_LOCATIONS.receiveFlow}
      />,
    );

    expect(screen.getByText("Ledger Nano S™ can not Clear Sign this transaction")).toBeVisible();
    expect(screen.getByText("Proceed at your own risk")).toBeVisible();

    const continueButton = screen.getByTestId("enabled-warning-deprecation-continue");
    await user.press(continueButton);
    expect(mockOnContinue).toHaveBeenCalled();
  });

  it("should not render deprecation warning if deprecate is false", () => {
    const mockAction = {
      useHook: jest.fn(() => ({
        deviceDeprecationRules: null,
      })),
      mapResult: jest.fn(),
    };

    render(
      <DeviceAction
        action={mockAction}
        request={{}}
        device={nanoS}
        location={HOOKS_TRACKING_LOCATIONS.sendFlow}
      />,
    );

    expect(screen.queryByText("Ledger Nano S™")).toBeNull();
  });

  it("should call onContinue immediately if skipDeprecation is true", () => {
    const mockOnContinue = jest.fn();
    const deviceDeprecationRules: DeviceDeprecationRules = {
      modelId: DeviceModelId.nanoS,
      date: new Date("2023-12-31"),
      warningScreenVisible: false,
      clearSigningScreenVisible: false,
      errorScreenVisible: false,
      warningScreenRules: {
        deprecatedFlow: ["send"],
        exception: [],
      },
      errorScreenRules: {
        deprecatedFlow: ["send"],
        exception: [],
      },
      clearSigningScreenRules: {
        deprecatedFlow: ["send"],
        exception: [],
      },
      onContinue: mockOnContinue,
    };

    const mockAction = {
      useHook: jest.fn(() => ({
        deviceDeprecationRules,
        displayDeprecateWarning: false,
        device: nanoS,
      })),
      mapResult: jest.fn(),
    };

    render(
      <DeviceAction
        action={mockAction}
        request={{ account: ETH_ACCOUNT, tokenCurrency: { name: "someToken" } }}
        device={nanoS}
        location={HOOKS_TRACKING_LOCATIONS.sendFlow}
      />,
    );

    expect(mockOnContinue).toHaveBeenCalled();
  });

  it("should display Error Screen", () => {
    const mockAction = {
      useHook: jest.fn(() => ({
        deviceDeprecationRules: null,
        error: new Error("device-deprecation"),
        displayDeprecateWarning: false,
        device: nanoS,
      })),
      mapResult: jest.fn(),
    };

    render(
      <DeviceAction
        action={mockAction}
        request={{ account: ETH_ACCOUNT }}
        device={nanoS}
        location={HOOKS_TRACKING_LOCATIONS.sendFlow}
      />,
    );

    expect(screen.getByText("Ledger Nano S™ does not support this feature")).toBeVisible();
  });
});

describe("DeviceAction - Nano S deprecation by currency", () => {
  const renderSendOnNanoS = (params: { currencies?: string[] } | undefined) => {
    const mockAction = {
      useHook: jest.fn(() => ({ deviceDeprecationRules: null, device: nanoS })),
      mapResult: jest.fn(),
    };

    return render(
      <DeviceAction
        action={mockAction}
        request={{ account: ETH_ACCOUNT }}
        device={nanoS}
        location={HOOKS_TRACKING_LOCATIONS.sendFlow}
      />,
      {
        overrideInitialState: withFlagOverrides({
          llmNanoSDeprecation: { enabled: true, params },
        }),
      },
    );
  };

  it("shows the error screen when the currency is listed in the flag params", () => {
    renderSendOnNanoS({ currencies: ["Ethereum"] });

    expect(screen.getByText("Ledger Nano S™ does not support this feature")).toBeVisible();
  });

  it("does not show the error screen when the currency is not listed in the flag params", () => {
    renderSendOnNanoS({ currencies: ["Hedera"] });

    expect(screen.queryByText("Ledger Nano S™ does not support this feature")).toBeNull();
  });

  it("does not show the error screen when the flag has no params", () => {
    renderSendOnNanoS(undefined);

    expect(screen.queryByText("Ledger Nano S™ does not support this feature")).toBeNull();
  });

  it("does not show the error screen when the flag params have no currencies", () => {
    renderSendOnNanoS({});

    expect(screen.queryByText("Ledger Nano S™ does not support this feature")).toBeNull();
  });
});

describe("DeviceAction - read-only mode", () => {
  it("GIVEN the action fails to open the transport WHEN it returns an error result THEN it keeps read-only mode", () => {
    const mockAction = {
      useHook: jest.fn(() => ({ device: nanoS })),
      mapResult: jest.fn(() => ({ completeExchangeError: new Error("transport") })),
    };

    const { store } = render(<DeviceAction action={mockAction} request={{}} device={nanoS} />);

    expect(store.getState().settings.readOnlyModeEnabled).toBe(true);
  });
});
