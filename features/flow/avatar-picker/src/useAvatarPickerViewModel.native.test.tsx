import React, { type ReactNode } from "react";
import { configureStore } from "@reduxjs/toolkit";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react-native";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { Provider } from "react-redux";
import { avatarApi } from "@domain/api-avatar";
import avatarReducer, { selectAvatar, type StoredAvatar } from "@domain/entity-avatar";
import { mockAvatar } from "@domain/entity-avatar/schema.mock";
import { lwIconsApiExtra } from "@shared/api-services";
import { track } from "@shared/analytics";
import { I18nTestProvider } from "@shared/i18n/testing";
import { useAvatarPickerViewModel } from "./useAvatarPickerViewModel";

jest.mock("@shared/analytics", () => ({ track: jest.fn() }));

const CDN_URL = "https://icons.test/cdn";
const MANIFEST_URL = `${CDN_URL}/Avatars/v1/manifest.json`;

const manifest = {
  icons: ["basketball", "beer", "billiard", "cherry", "chess", "dog", "kite", "user"],
  colors: ["black", "blue", "green", "yellow"],
};

const resources = {
  en: {
    translation: {
      avatar: {
        picker: {
          title: "Choose your icon",
          caption: "Caption",
          apply: "Apply",
          previewAlt: "Avatar preview",
          iconsLabel: "Avatar icons",
          colorsLabel: "Avatar colours",
          loading: "Loading the icons",
          error: "The icons could not be loaded",
          retry: "Try again",
        },
      },
    },
  },
};

const stores: ReturnType<typeof makeStore>[] = [];

function makeStore(avatar: StoredAvatar) {
  return configureStore({
    reducer: { avatar: avatarReducer, [avatarApi.reducerPath]: avatarApi.reducer },
    middleware: gdm =>
      gdm({ thunk: { extraArgument: lwIconsApiExtra({ lwIconsCdnUrl: CDN_URL }) } }).concat(
        avatarApi.middleware,
      ),
    preloadedState: { avatar },
  });
}

function renderPicker(
  avatar: StoredAvatar = mockAvatar({ icon: "user", color: "black" }),
  isOpen = true,
) {
  const store = makeStore(avatar);
  stores.push(store);
  const onClose = jest.fn();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <Provider store={store}>
      <I18nTestProvider resources={resources}>{children}</I18nTestProvider>
    </Provider>
  );
  const hook = renderHook(
    ({ isOpen }: { isOpen: boolean }) => useAvatarPickerViewModel({ isOpen, onClose }),
    { wrapper, initialProps: { isOpen } },
  );
  return { ...hook, store, onClose };
}

function selectOption(options: readonly { id: string; onSelect: () => void }[], id: string) {
  const option = options.find(item => item.id === id);
  if (!option) throw new Error(`Missing picker option: ${id}`);
  act(option.onSelect);
}

async function renderReadyPicker(avatar?: StoredAvatar) {
  const picker = renderPicker(avatar);
  await waitFor(() => expect(picker.result.current.status).toBe("ready"));
  return picker;
}

describe("useAvatarPickerViewModel", () => {
  const server = setupServer();

  beforeAll(() => {
    jest.useFakeTimers();
    server.listen({ onUnhandledRequest: "error" });
  });
  beforeEach(() => {
    jest.mocked(track).mockClear();
    server.use(http.get(MANIFEST_URL, () => HttpResponse.json(manifest)));
  });
  afterEach(async () => {
    cleanup();
    for (const store of stores.splice(0)) {
      await Promise.all(store.dispatch(avatarApi.util.getRunningQueriesThunk()));
      store.dispatch(avatarApi.util.resetApiState());
    }
    await jest.runOnlyPendingTimersAsync();
    server.resetHandlers();
  });
  afterAll(() => {
    server.close();
    jest.useRealTimers();
  });

  describe("when the picker opens and closes", () => {
    const manifestEndpoint = jest.fn<Response, []>();

    beforeEach(() => {
      manifestEndpoint.mockReset().mockImplementation(() => HttpResponse.json(manifest));
      server.use(http.get(MANIFEST_URL, manifestEndpoint));
    });

    it("should send no request while the picker is closed", async () => {
      renderPicker(undefined, false);
      await jest.runOnlyPendingTimersAsync();

      expect(manifestEndpoint).not.toHaveBeenCalled();
    });

    it("should send one request when the picker opens", async () => {
      const { result, rerender } = renderPicker(undefined, false);

      rerender({ isOpen: true });

      await waitFor(() => expect(result.current.status).toBe("ready"));
      expect(manifestEndpoint).toHaveBeenCalledTimes(1);
    });

    it("should offer the options at once without a new request when the picker reopens", async () => {
      const { result, rerender } = await renderReadyPicker();

      rerender({ isOpen: false });
      rerender({ isOpen: true });

      expect(result.current.status).toBe("ready");
      expect(manifestEndpoint).toHaveBeenCalledTimes(1);
    });
  });

  it("offers no option while the catalogue loads", () => {
    const { result } = renderPicker();

    expect(result.current.status).toBe("loading");
    expect(result.current.iconRows).toEqual([]);
    expect(result.current.colors).toEqual([]);
    expect(result.current.loadingLabel).toBe("Loading the icons");
  });

  it("does not save while the catalogue loads", () => {
    const { result, store, onClose } = renderPicker();

    act(() => result.current.onApply());

    expect(selectAvatar(store.getState())).toEqual({ icon: "user", color: "black" });
    expect(onClose).not.toHaveBeenCalled();
  });

  it("offers the icons of the catalogue in rows of four, the default icon first", async () => {
    const { result } = await renderReadyPicker();

    expect(result.current.iconRows.map(row => row.map(icon => icon.id))).toEqual([
      ["user", "basketball", "beer", "billiard"],
      ["cherry", "chess", "dog", "kite"],
    ]);
  });

  it("offers the colours of the catalogue, the default colour first", async () => {
    const { result } = await renderReadyPicker();

    expect(result.current.colors.map(color => color.id)).toEqual([
      "black",
      "blue",
      "green",
      "yellow",
    ]);
  });

  it("labels the groups and the preview", async () => {
    const { result } = await renderReadyPicker();

    expect(result.current.iconsGroupLabel).toBe("Avatar icons");
    expect(result.current.colorsGroupLabel).toBe("Avatar colours");
    expect(result.current.previewAlt).toBe("Avatar preview");
  });

  it("reuses the catalogue options across changes to the selection", async () => {
    const { result } = await renderReadyPicker();
    const { iconRows, colors } = result.current;

    selectOption(iconRows.flat(), "kite");
    selectOption(colors, "blue");

    expect(result.current.iconRows).toBe(iconRows);
    expect(result.current.colors).toBe(colors);
    expect(result.current.previewUrl).toMatch(/\/blue\/kite\.png$/);
  });

  it("selects the saved icon and colour", async () => {
    const { result } = await renderReadyPicker(mockAvatar({ icon: "beer", color: "yellow" }));

    expect(result.current.selected).toEqual({ icon: "beer", color: "yellow" });
  });

  it("selects the default avatar when the saved ids are not in the catalogue", async () => {
    const { result } = await renderReadyPicker(mockAvatar({ icon: "robot", color: "pink" }));

    expect(result.current.selected).toEqual({ icon: "user", color: "black" });
  });

  it("updates the preview without saving", async () => {
    const { result, store } = await renderReadyPicker();

    selectOption(result.current.iconRows.flat(), "beer");
    selectOption(result.current.colors, "yellow");

    expect(result.current.previewUrl).toMatch(/\/yellow\/beer\.png$/);
    expect(selectAvatar(store.getState())).toEqual({ icon: "user", color: "black" });
  });

  it("saves the draft, tracks it and closes on apply", async () => {
    const { result, store, onClose } = await renderReadyPicker();

    selectOption(result.current.iconRows.flat(), "beer");
    selectOption(result.current.colors, "yellow");
    act(() => result.current.onApply());

    expect(selectAvatar(store.getState())).toEqual({ icon: "beer", color: "yellow" });
    expect(track).toHaveBeenCalledWith("button_clicked", {
      button: "apply",
      page: "Avatar selection",
      icon: "beer",
      colour: "yellow",
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("discards the draft on close", async () => {
    const { result, store, onClose } = await renderReadyPicker();

    selectOption(result.current.iconRows.flat(), "beer");
    act(() => result.current.onClose());

    expect(selectAvatar(store.getState())).toEqual({ icon: "user", color: "black" });
    expect(result.current.previewUrl).toMatch(/\/black\/user\.png$/);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("discards the draft when the picker is closed from outside", async () => {
    const { result, rerender, onClose } = await renderReadyPicker();

    selectOption(result.current.iconRows.flat(), "beer");
    rerender({ isOpen: false });
    rerender({ isOpen: true });

    expect(result.current.previewUrl).toMatch(/\/black\/user\.png$/);
    expect(onClose).not.toHaveBeenCalled();
  });

  it("reports an error and loads the catalogue again on retry", async () => {
    server.use(http.get(MANIFEST_URL, () => new HttpResponse(null, { status: 503 })));
    const { result, store, onClose } = renderPicker(null);
    await waitFor(() => expect(result.current.status).toBe("error"));
    expect(result.current.errorLabel).toBe("The icons could not be loaded");
    act(() => result.current.onApply());
    expect(selectAvatar(store.getState())).toBeNull();
    expect(onClose).not.toHaveBeenCalled();

    server.use(http.get(MANIFEST_URL, () => HttpResponse.json(manifest)));
    act(() => result.current.onRetry());

    await waitFor(() => expect(result.current.status).toBe("ready"));
  });
});
