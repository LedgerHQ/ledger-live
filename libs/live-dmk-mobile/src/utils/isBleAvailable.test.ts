import { Platform } from "react-native";

import { isBleAvailable } from "./isBleAvailable";

jest.mock("expo-device", () => ({ __esModule: true, isDevice: true }));

const setEnvironment = (environment: {
  isDevice: boolean;
  platformOS: typeof Platform.OS;
  isDevBuild: boolean;
}) => {
  Object.assign(jest.requireMock("expo-device"), { isDevice: environment.isDevice });
  Object.assign(Platform, { OS: environment.platformOS });
  Object.assign(globalThis, { __DEV__: environment.isDevBuild });
};

describe("isBleAvailable", () => {
  afterEach(() => {
    Reflect.deleteProperty(Platform, "OS");
    Reflect.deleteProperty(globalThis, "__DEV__");
  });

  it.each([
    { platformOS: "ios", isDevBuild: true, isDevice: true, expected: true },
    { platformOS: "ios", isDevBuild: false, isDevice: true, expected: true },
    { platformOS: "android", isDevBuild: true, isDevice: true, expected: true },
    { platformOS: "android", isDevBuild: false, isDevice: true, expected: true },
    { platformOS: "ios", isDevBuild: true, isDevice: false, expected: false },
    { platformOS: "ios", isDevBuild: false, isDevice: false, expected: false },
    { platformOS: "android", isDevBuild: true, isDevice: false, expected: false },
    { platformOS: "android", isDevBuild: false, isDevice: false, expected: true },
  ] as const)(
    "GIVEN $platformOS with isDevice $isDevice and __DEV__ $isDevBuild, WHEN checking Bluetooth, THEN it should return $expected",
    ({ platformOS, isDevBuild, isDevice, expected }) => {
      // GIVEN
      setEnvironment({ platformOS, isDevBuild, isDevice });

      // WHEN
      const result = isBleAvailable();

      // THEN
      expect(result).toBe(expected);
    },
  );
});
