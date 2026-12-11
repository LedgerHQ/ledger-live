import { act, waitFor } from "@testing-library/react";
import { DeviceModelId } from "@ledgerhq/devices";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import getDeviceInfo from "@ledgerhq/live-common/hw/getDeviceInfo";
import { useAvailableLanguagesForDevice } from "@ledgerhq/live-common/manager/useAvailableLanguagesForDevice";
import type { DeviceInfo, Language } from "@ledgerhq/types-live";
import { renderHook } from "tests/testSetup";
import { setDrawer } from "~/renderer/drawers/Provider";
import { useChangeLanguagePrompt } from "./useChangeLanguagePrompt";

jest.mock("@ledgerhq/live-common/hw/deviceAccess", () => ({
  withDevice: jest.fn(() => (job: (transport: unknown) => unknown) => job({})),
}));
jest.mock("@ledgerhq/live-common/hw/getDeviceInfo", () => ({
  __esModule: true,
  default: jest.fn(),
}));
jest.mock("@ledgerhq/live-common/manager/useAvailableLanguagesForDevice", () => ({
  useAvailableLanguagesForDevice: jest.fn(),
}));
jest.mock("~/renderer/drawers/Provider", () => ({
  ...jest.requireActual("~/renderer/drawers/Provider"),
  setDrawer: jest.fn(),
}));

const ENGLISH_LANGUAGE_ID = 0;
const READ_TIMEOUT_MS = 10_000;

const mockedGetDeviceInfo = jest.mocked(getDeviceInfo);
const mockedUseAvailableLanguages = jest.mocked(useAvailableLanguagesForDevice);
const mockedSetDrawer = jest.mocked(setDrawer);

const device: Device = { deviceId: "device-id", modelId: DeviceModelId.stax, wired: true };
const englishDeviceInfo = { languageId: ENGLISH_LANGUAGE_ID } as DeviceInfo;

function givenDeviceLanguages(availableLanguages: Language[]) {
  mockedUseAvailableLanguages.mockImplementation(deviceInfo =>
    deviceInfo
      ? { availableLanguages, loaded: true, error: null }
      : { availableLanguages: [], loaded: false, error: null },
  );
}

function renderPrompt(appLanguage: string, onDone?: () => void) {
  return renderHook(() => useChangeLanguagePrompt({ device, onDone }), {
    initialState: { settingsLanguage: { language: appLanguage } },
  });
}

function renderDialogPrompt(appLanguage: string, onDone?: () => void) {
  return renderHook(() => useChangeLanguagePrompt({ device, onDone, presentation: "dialog" }), {
    initialState: { settingsLanguage: { language: appLanguage } },
  });
}

function lastOpenedDrawer() {
  const openCalls = mockedSetDrawer.mock.calls.filter(([Component]) => Component !== undefined);
  const [, props, options] = openCalls[openCalls.length - 1];
  return {
    props: props as { onClose: () => void },
    options: options as { onRequestClose: () => void },
  };
}

describe("useChangeLanguagePrompt", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedGetDeviceInfo.mockResolvedValue(englishDeviceInfo);
    givenDeviceLanguages(["english", "french"]);
  });

  it("offers the app language and stays not done while the drawer is open", async () => {
    const onDone = jest.fn();
    renderPrompt("fr", onDone);

    await waitFor(() => expect(mockedSetDrawer).toHaveBeenCalled());
    expect(onDone).not.toHaveBeenCalled();
  });

  it("is done once when the drawer is closed with its close button", async () => {
    const onDone = jest.fn();
    renderPrompt("fr", onDone);
    await waitFor(() => expect(mockedSetDrawer).toHaveBeenCalled());

    act(() => lastOpenedDrawer().props.onClose());
    act(() => lastOpenedDrawer().props.onClose());

    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("is done once and closes the drawer on Escape or a click outside", async () => {
    const onDone = jest.fn();
    renderPrompt("fr", onDone);
    await waitFor(() => expect(mockedSetDrawer).toHaveBeenCalled());

    act(() => lastOpenedDrawer().options.onRequestClose());

    expect(mockedSetDrawer).toHaveBeenLastCalledWith(undefined);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it.each([
    {
      reason: "the device already uses the app language",
      appLanguage: "en",
      languages: ["english", "french"],
    },
    {
      reason: "the app language has no device equivalent",
      appLanguage: "ja",
      languages: ["english", "french"],
    },
    {
      reason: "the firmware does not offer the app language",
      appLanguage: "fr",
      languages: ["english"],
    },
    { reason: "the language list could not be loaded", appLanguage: "fr", languages: [] },
  ])("is done once without a drawer when $reason", async ({ appLanguage, languages }) => {
    givenDeviceLanguages(languages as Language[]);
    const onDone = jest.fn();
    renderPrompt(appLanguage, onDone);

    await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
    expect(mockedSetDrawer).not.toHaveBeenCalled();
  });

  it("is done once when the device info cannot be read", async () => {
    mockedGetDeviceInfo.mockRejectedValue(new Error("disconnected"));
    const onDone = jest.fn();
    renderPrompt("fr", onDone);

    await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
    expect(mockedSetDrawer).not.toHaveBeenCalled();
  });

  it("is done once when the device info takes too long to read", async () => {
    jest.useFakeTimers();
    try {
      mockedGetDeviceInfo.mockReturnValue(new Promise<DeviceInfo>(() => {}));
      const onDone = jest.fn();
      renderPrompt("fr", onDone);

      await act(async () => {
        jest.advanceTimersByTime(READ_TIMEOUT_MS - 1);
      });
      expect(onDone).not.toHaveBeenCalled();

      await act(async () => {
        jest.advanceTimersByTime(1);
      });
      expect(onDone).toHaveBeenCalledTimes(1);
      expect(mockedSetDrawer).not.toHaveBeenCalled();
    } finally {
      jest.useRealTimers();
    }
  });

  it("is done once when the language list takes too long to load", async () => {
    jest.useFakeTimers();
    try {
      mockedUseAvailableLanguages.mockImplementation(() => ({
        availableLanguages: [],
        loaded: false,
        error: null,
      }));
      const onDone = jest.fn();
      renderPrompt("fr", onDone);

      await act(async () => {
        jest.advanceTimersByTime(READ_TIMEOUT_MS);
      });

      expect(onDone).toHaveBeenCalledTimes(1);
    } finally {
      jest.useRealTimers();
    }
  });

  it("does not offer the language when the device answers after the time limit", async () => {
    jest.useFakeTimers();
    try {
      let answerDeviceInfo: (deviceInfo: DeviceInfo) => void = () => {};
      mockedGetDeviceInfo.mockReturnValue(
        new Promise<DeviceInfo>(resolve => {
          answerDeviceInfo = resolve;
        }),
      );
      const onDone = jest.fn();
      const { result } = renderDialogPrompt("fr", onDone);

      await act(async () => {
        jest.advanceTimersByTime(READ_TIMEOUT_MS);
      });
      await act(async () => {
        answerDeviceInfo(englishDeviceInfo);
      });

      expect(onDone).toHaveBeenCalledTimes(1);
      expect(result.current.languageDialog).toBeNull();
      expect(mockedSetDrawer).not.toHaveBeenCalled();
    } finally {
      jest.useRealTimers();
    }
  });

  it("still offers the app language when no onDone is given", async () => {
    renderPrompt("fr");

    await waitFor(() => expect(mockedSetDrawer).toHaveBeenCalled());
  });

  describe("as a dialog", () => {
    it("offers the app language in a dialog, without the drawer", async () => {
      const onDone = jest.fn();
      const { result } = renderDialogPrompt("fr", onDone);

      await waitFor(() => expect(result.current.languageDialog).not.toBeNull());
      expect(result.current.languageDialog).toMatchObject({ currentLanguage: "fr" });
      expect(mockedSetDrawer).not.toHaveBeenCalled();
      expect(onDone).not.toHaveBeenCalled();
    });

    it("is done once and hides the dialog when it is closed", async () => {
      const onDone = jest.fn();
      const { result } = renderDialogPrompt("fr", onDone);
      await waitFor(() => expect(result.current.languageDialog).not.toBeNull());

      act(() => result.current.languageDialog?.onClose());

      expect(result.current.languageDialog).toBeNull();
      expect(onDone).toHaveBeenCalledTimes(1);
    });

    it("is done once without a dialog when there is nothing to offer", async () => {
      const onDone = jest.fn();
      const { result } = renderDialogPrompt("en", onDone);

      await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
      expect(result.current.languageDialog).toBeNull();
    });
  });

  it("never offers a dialog in the drawer presentation", async () => {
    const { result } = renderPrompt("fr");

    await waitFor(() => expect(mockedSetDrawer).toHaveBeenCalled());
    expect(result.current.languageDialog).toBeNull();
  });
});
