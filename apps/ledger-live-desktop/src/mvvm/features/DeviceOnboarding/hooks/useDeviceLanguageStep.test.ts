import { NEVER, Observable, of, throwError } from "rxjs";
import { DeviceModelId } from "@ledgerhq/devices";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { withDevice } from "@ledgerhq/live-common/hw/deviceAccess";
import { useAvailableLanguagesForDevice } from "@ledgerhq/live-common/manager/useAvailableLanguagesForDevice";
import type { Language } from "@ledgerhq/types-live";
import { act, renderHook } from "tests/testSetup";
import { useDeviceLanguageStep } from "./useDeviceLanguageStep";

jest.mock("@ledgerhq/live-common/hw/deviceAccess", () => ({ withDevice: jest.fn() }));
jest.mock("@ledgerhq/live-common/manager/useAvailableLanguagesForDevice", () => ({
  useAvailableLanguagesForDevice: jest.fn(),
}));

const CHECK_TIMEOUT_MS = 10_000;
const device: Device = { deviceId: "", modelId: DeviceModelId.stax, wired: true };
const englishDevice = of({ languageId: 0 });

function givenRead(read: Observable<unknown>) {
  jest.mocked(withDevice).mockReturnValue((() => read) as ReturnType<typeof withDevice>);
}

function givenLanguages(availableLanguages: Language[]) {
  jest.mocked(useAvailableLanguagesForDevice).mockImplementation(deviceInfo => ({
    availableLanguages: deviceInfo ? availableLanguages : [],
    loaded: !!deviceInfo,
    error: null,
  }));
}

function renderStep(language = "fr") {
  return renderHook((current: Device | undefined) => useDeviceLanguageStep(current), {
    initialProps: device,
    initialState: { settingsLanguage: { language } },
  });
}

describe("useDeviceLanguageStep", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.mocked(withDevice).mockReset();
    givenRead(englishDevice);
    givenLanguages(["english", "french"]);
  });
  afterEach(() => jest.useRealTimers());

  it("should stay pending with an offer until the offer is closed", () => {
    const { result } = renderStep();
    act(() => jest.advanceTimersByTime(CHECK_TIMEOUT_MS));
    expect(result.current).toMatchObject({
      isPending: true,
      offer: { device, language: "french" },
    });

    act(() => result.current.offer?.onClose());
    expect(result.current).toEqual({ isPending: false, offer: null });
  });

  it.each<[string, string, Language[]]>([
    ["the device already uses the app language", "en", ["english", "french"]],
    ["devices do not support the app language", "ja", ["english", "french"]],
    ["the firmware does not have the app language", "fr", ["english"]],
  ])("should finish without an offer when %s", (_, appLanguage, languages) => {
    givenLanguages(languages);
    expect(renderStep(appLanguage).result.current).toEqual({ isPending: false, offer: null });
  });

  it("should finish without an offer when the device cannot be read", () => {
    givenRead(throwError(() => new Error("unreadable")));
    expect(renderStep().result.current).toEqual({ isPending: false, offer: null });
  });

  it("should cancel the read and finish when the device does not answer in time", () => {
    const cancelRead = jest.fn();
    givenRead(new Observable(() => cancelRead));
    const { result } = renderStep();

    act(() => jest.advanceTimersByTime(CHECK_TIMEOUT_MS - 1));
    expect(result.current.isPending).toBe(true);
    act(() => jest.advanceTimersByTime(1));
    expect(result.current).toEqual({ isPending: false, offer: null });
    expect(cancelRead).toHaveBeenCalledTimes(1);
  });

  it("should finish when the language list does not load in time", () => {
    jest
      .mocked(useAvailableLanguagesForDevice)
      .mockReturnValue({ availableLanguages: [], loaded: false, error: null });
    const { result } = renderStep();

    act(() => jest.advanceTimersByTime(CHECK_TIMEOUT_MS));
    expect(result.current).toEqual({ isPending: false, offer: null });
  });

  it("should check again when the device comes back during the check", () => {
    givenRead(NEVER);
    const { result, rerender } = renderStep();

    rerender(undefined);
    expect(result.current).toEqual({ isPending: false, offer: null });

    givenRead(englishDevice);
    rerender(device);
    expect(result.current.offer).toMatchObject({ language: "french" });
  });

  it("should hide an open offer while the device is away and never repeat a closed one", () => {
    const { result, rerender } = renderStep();
    rerender(undefined);
    expect(result.current.offer).toBeNull();
    rerender(device);
    act(() => result.current.offer?.onClose());

    rerender(undefined);
    rerender(device);
    expect(result.current).toEqual({ isPending: false, offer: null });
    expect(withDevice).toHaveBeenCalledTimes(1);
  });
});
