import { renderHook } from "@testing-library/react-native";
import { useIsNewSettingsEnabled } from "@features/flow-settings";
import { updateIdentify } from "~/analytics";
import { useNewSettingsIdentify } from "./useNewSettingsIdentify";

jest.mock("@features/flow-settings", () => ({ useIsNewSettingsEnabled: jest.fn() }));
jest.mock("~/analytics", () => ({ updateIdentify: jest.fn() }));

const mockIsNewSettingsEnabled = jest.mocked(useIsNewSettingsEnabled);

beforeEach(() => jest.mocked(updateIdentify).mockClear());

describe("useNewSettingsIdentify", () => {
  it("identifies nothing more while the flag keeps its first value", () => {
    mockIsNewSettingsEnabled.mockReturnValue(false);

    const { rerender } = renderHook(() => useNewSettingsIdentify());
    rerender({});

    expect(updateIdentify).not.toHaveBeenCalled();
  });

  it("identifies again each time the flag changes", () => {
    mockIsNewSettingsEnabled.mockReturnValue(false);
    const { rerender } = renderHook(() => useNewSettingsIdentify());

    mockIsNewSettingsEnabled.mockReturnValue(true);
    rerender({});
    mockIsNewSettingsEnabled.mockReturnValue(false);
    rerender({});

    expect(updateIdentify).toHaveBeenCalledTimes(2);
  });
});
