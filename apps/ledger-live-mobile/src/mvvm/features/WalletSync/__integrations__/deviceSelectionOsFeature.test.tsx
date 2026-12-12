import React from "react";
import { render, screen } from "@tests/test-renderer";
import { getKeyRingDeviceInitialization } from "@features/platform-key-ring";
import DeviceSelection from "../screens/DeviceSelection";

jest.mock("@features/platform-key-ring", () => {
  const actual = jest.requireActual("@features/platform-key-ring");
  return {
    ...actual,
    getKeyRingDeviceInitialization: jest.fn(actual.getKeyRingDeviceInitialization),
  };
});

jest.mock("~/hooks/deviceActions", () => ({
  useAppDeviceAction: () => jest.fn(),
  useSelectDevice: () => ({
    device: null,
    selectDevice: jest.fn(),
    registerDeviceSelection: jest.fn(),
  }),
}));

jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual("@react-navigation/native"),
  useIsFocused: () => true,
  useNavigation: () => ({ setOptions: jest.fn() }),
}));

jest.mock("~/components/SelectDevice2", () => {
  const { View } = require("react-native");
  return { __esModule: true, default: () => <View testID="select-device-2" /> };
});

jest.mock("~/components/DeviceActionModal", () => {
  const { View } = require("react-native");
  return { __esModule: true, default: () => <View testID="device-action-modal" /> };
});

jest.mock("~/components/GenericErrorView", () => {
  const { Text } = require("react-native");
  return {
    __esModule: true,
    default: ({ error }: { error: Error }) => (
      <Text testID="generic-error-view">{error.message}</Text>
    ),
  };
});

const props = {
  goToFollowInstructions: jest.fn(),
  route: { params: {} } as never,
  navigation: { setOptions: jest.fn() } as never,
};

describe("DeviceSelection when the device needs an OS feature", () => {
  it("should show the generic error of the device-unsupported failure instead of the device list", () => {
    jest.mocked(getKeyRingDeviceInitialization).mockReturnValueOnce({
      kind: "os-feature",
      feature: "lkrp",
      minimumOsVersion: "2.0.0",
    });

    render(<DeviceSelection {...props} />);

    expect(screen.getByTestId("generic-error-view")).toHaveTextContent(
      "The device needs lkrp from OS 2.0.0",
    );
    expect(screen.queryByTestId("select-device-2")).toBeNull();
    expect(screen.queryByTestId("device-action-modal")).toBeNull();
  });

  it("should show the device list when the device needs an app", () => {
    render(<DeviceSelection {...props} />);

    expect(screen.getByTestId("select-device-2")).toBeVisible();
    expect(screen.queryByTestId("generic-error-view")).toBeNull();
  });
});
