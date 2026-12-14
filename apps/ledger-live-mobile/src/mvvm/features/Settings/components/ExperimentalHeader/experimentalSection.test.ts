import { getExperimentalSection } from "./experimentalSection";

describe("getExperimentalSection", () => {
  it("opens Developer when only developer settings are active", () => {
    expect(getExperimentalSection(["MANAGER_DEV_MODE", "MOCK_APP_UPDATE"])).toBe("developer");
  });

  it("opens Debug when only debug settings are active", () => {
    expect(getExperimentalSection(["FORCE_PROVIDER", "ENABLE_NETWORK_LOGS"])).toBe("debug");
  });

  it("opens Developer when both are active", () => {
    expect(getExperimentalSection(["PLATFORM_DEBUG", "EIP1559_BASE_FEE_MULTIPLIER"])).toBe(
      "developer",
    );
  });
});
