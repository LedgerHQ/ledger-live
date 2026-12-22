import { NEVER, Observable, of, throwError } from "rxjs";
import { DeviceModelId } from "@ledgerhq/devices";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { withDevice } from "@ledgerhq/live-common/hw/deviceAccess";
import manager from "@ledgerhq/live-common/manager/index";
import type { Language } from "@ledgerhq/types-live";
import { act, renderHook } from "tests/testSetup";
import { useDeviceLanguageStep } from "./useDeviceLanguageStep";

jest.mock("@ledgerhq/live-common/hw/deviceAccess", () => ({ withDevice: jest.fn() }));

const CHECK_TIMEOUT_MS = 10_000;
const device: Device = { deviceId: "", modelId: DeviceModelId.stax, wired: true };
const englishDevice = of({ languageId: 0 });
const skipped = { isPending: false, offer: null };

function givenRead(read: Observable<unknown>) {
  jest.mocked(withDevice).mockReturnValue((() => read) as ReturnType<typeof withDevice>);
}

function givenLanguages(languages: Promise<Language[]>) {
  return jest.spyOn(manager, "getAvailableLanguagesDevice").mockReturnValue(languages);
}

const flush = () => act(async () => {});

async function renderStep(language = "fr") {
  const initialProps: { current: Device | undefined; run: string } = {
    current: device,
    run: "first",
  };
  const { result, rerender } = renderHook(
    ({ current, run }: typeof initialProps) => useDeviceLanguageStep(current, run),
    {
      initialProps,
      initialState: { settingsLanguage: { language } },
    },
  );
  await flush();
  const show = async (current: Device | undefined, run = "first") => {
    rerender({ current, run });
    await flush();
  };
  return { result, show };
}

describe("useDeviceLanguageStep", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    givenRead(englishDevice);
    givenLanguages(Promise.resolve(["english", "french"]));
  });
  afterEach(() => jest.useRealTimers());

  it("should stay pending with an offer until the offer is closed", async () => {
    const { result } = await renderStep();
    act(() => jest.advanceTimersByTime(CHECK_TIMEOUT_MS));
    expect(result.current).toMatchObject({
      isPending: true,
      offer: { device, language: "french" },
    });

    act(() => result.current.offer?.onClose());
    expect(result.current).toEqual(skipped);
  });

  it("should not read the device when devices do not support the app language", async () => {
    const { result } = await renderStep("ja");
    expect(result.current).toEqual(skipped);
    expect(withDevice).not.toHaveBeenCalled();
  });

  it("should not load the language list when the device already uses the app language", async () => {
    const getLanguages = givenLanguages(new Promise(() => {}));
    const { result } = await renderStep("en");
    expect(result.current).toEqual(skipped);
    expect(getLanguages).not.toHaveBeenCalled();
  });

  it("should finish without an offer when the firmware does not have the app language", async () => {
    givenLanguages(Promise.resolve(["english"]));
    expect((await renderStep()).result.current).toEqual(skipped);
  });

  it("should finish without an offer when the device cannot be read", async () => {
    givenRead(throwError(() => new Error("unreadable")));
    expect((await renderStep()).result.current).toEqual(skipped);
  });

  it("should finish without an offer when the language list fails to load", async () => {
    givenLanguages(Promise.reject(new Error("offline")));
    expect((await renderStep()).result.current).toEqual(skipped);
  });

  it("should cancel the read and finish when the device does not answer in time", async () => {
    const cancelRead = jest.fn();
    givenRead(new Observable(() => cancelRead));
    const { result } = await renderStep();

    act(() => jest.advanceTimersByTime(CHECK_TIMEOUT_MS - 1));
    expect(result.current.isPending).toBe(true);
    act(() => jest.advanceTimersByTime(1));
    expect(result.current).toEqual(skipped);
    expect(cancelRead).toHaveBeenCalledTimes(1);
  });

  it("should finish when the language list does not load in time", async () => {
    givenLanguages(new Promise(() => {}));
    const { result } = await renderStep();
    expect(result.current.isPending).toBe(true);

    act(() => jest.advanceTimersByTime(CHECK_TIMEOUT_MS));
    expect(result.current).toEqual(skipped);
  });

  it("should check again when the device comes back during the check", async () => {
    givenRead(NEVER);
    const { result, show } = await renderStep();
    await show(undefined);
    expect(result.current).toEqual(skipped);

    givenRead(englishDevice);
    await show(device);
    expect(result.current.offer).toMatchObject({ language: "french" });
  });

  it("should show an unanswered offer again when the device comes back", async () => {
    const { result, show } = await renderStep();
    await show(undefined);
    expect(result.current.offer).toBeNull();

    await show(device);
    expect(result.current.offer).toMatchObject({ language: "french" });
  });

  it("should not repeat the offer when the device drops after the install started", async () => {
    const { result, show } = await renderStep();
    act(() => result.current.offer?.onInstallStarted());
    expect(result.current.offer).not.toBeNull();

    await show(undefined);
    await show(device);
    expect(result.current).toEqual(skipped);
  });

  it("should not repeat a closed offer in the same run, but check again in a new run", async () => {
    const { result, show } = await renderStep();
    act(() => result.current.offer?.onClose());
    await show(undefined);
    await show(device);
    expect(result.current).toEqual(skipped);
    expect(withDevice).toHaveBeenCalledTimes(1);

    await show(device, "second");
    expect(withDevice).toHaveBeenCalledTimes(2);
    expect(result.current.offer).toMatchObject({ language: "french" });
  });
});
