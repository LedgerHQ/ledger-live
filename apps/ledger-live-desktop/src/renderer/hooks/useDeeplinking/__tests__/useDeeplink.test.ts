import { act, renderHook, waitFor, withFlagOverrides } from "tests/testSetup";
import { deeplink } from "~/renderer/bridge";
import useDeeplink from "..";
import { listenForStartupDeeplink } from "../startupDeeplink";

const mockHandler = jest.fn();

const listeners = new Set<(url: string) => void>();

function emitDeepLink(url: string) {
  for (const listener of [...listeners]) listener(url);
}

jest.mock("../useDeepLinkHandler", () => ({
  useDeepLinkHandler: () => ({
    handler: mockHandler,
  }),
}));

describe("useDeeplink", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    listeners.clear();
    jest.mocked(deeplink.onOpen).mockImplementation(callback => {
      listeners.add(callback);
      return () => {
        listeners.delete(callback);
      };
    });
  });

  it("handles the first Recover close link once after startup", () => {
    const startup = jest.fn();
    listenForStartupDeeplink(startup);
    renderHook(() => useDeeplink());

    act(() => emitDeepLink("ledgerlive://portfolio"));

    expect(startup).not.toHaveBeenCalled();
    expect(mockHandler).toHaveBeenCalledTimes(1);
    expect(mockHandler).toHaveBeenCalledWith("ledgerlive://portfolio", false);
  });

  it("keeps the first link received before the app is ready", () => {
    const startup = jest.fn();
    listenForStartupDeeplink(startup);
    emitDeepLink("ledgerlive://recover");
    emitDeepLink("ledgerlive://portfolio");

    expect(startup).toHaveBeenCalledTimes(1);
    expect(startup).toHaveBeenCalledWith("ledgerlive://recover");
  });

  it("should queue background deeplinks while locked and replay them as background when hardening is enabled", async () => {
    const url = "ledgerlive://swap";
    const { store } = renderHook(() => useDeeplink(), {
      initialState: {
        ...withFlagOverrides({ lwdDeeplinkOpenHardening: { enabled: true } }),
        application: { isLocked: true },
        settings: {
          loaded: true,
          deepLinkUrl: null,
        },
      },
    });

    act(() => {
      emitDeepLink(url);
    });

    expect(mockHandler).not.toHaveBeenCalled();
    expect(store.getState().settings.deepLinkUrl).toBeNull();

    act(() => {
      store.dispatch({ type: "APPLICATION_SET_DATA", payload: { isLocked: false } });
    });

    await waitFor(() => {
      expect(mockHandler).toHaveBeenCalledWith(url, false);
    });
    expect(store.getState().settings.deepLinkUrl).toBeNull();
  });

  it("should replay startup deeplinks as app start once unlocked when hardening is enabled", async () => {
    const url = "ledgerlive://swap";
    const { store } = renderHook(() => useDeeplink(), {
      initialState: {
        ...withFlagOverrides({ lwdDeeplinkOpenHardening: { enabled: true } }),
        application: { isLocked: true },
        settings: {
          loaded: true,
          deepLinkUrl: url,
        },
      },
    });

    expect(mockHandler).not.toHaveBeenCalled();

    act(() => {
      store.dispatch({ type: "APPLICATION_SET_DATA", payload: { isLocked: false } });
    });

    await waitFor(() => {
      expect(mockHandler).toHaveBeenCalledWith(url, true);
      expect(store.getState().settings.deepLinkUrl).toBeNull();
    });
  });

  it("should process background deeplinks while locked when hardening is disabled", () => {
    const url = "ledgerlive://swap";
    const { store } = renderHook(() => useDeeplink(), {
      initialState: {
        ...withFlagOverrides({ lwdDeeplinkOpenHardening: { enabled: false } }),
        application: { isLocked: true },
        settings: {
          loaded: true,
          deepLinkUrl: null,
        },
      },
    });

    act(() => {
      emitDeepLink(url);
    });

    expect(mockHandler).toHaveBeenCalledWith(url, false);
    expect(store.getState().settings.deepLinkUrl).toBeNull();
  });
});
