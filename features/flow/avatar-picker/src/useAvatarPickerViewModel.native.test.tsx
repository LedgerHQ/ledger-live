import React, { type ReactNode } from "react";
import { configureStore } from "@reduxjs/toolkit";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react-native";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { Provider } from "react-redux";
import { avatarApi } from "@domain/api-avatar";
import avatarReducer, {
  AvatarColorIdSchema,
  AvatarIconIdSchema,
  selectAvatar,
  type StoredAvatar,
} from "@domain/entity-avatar";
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

async function renderReadyPicker(avatar?: StoredAvatar) {
  const picker = renderPicker(avatar);
  await waitFor(() => expect(picker.result.current.status).toBe("ready"));
  return picker;
}

describe("useAvatarPickerViewModel", () => {
  const server = setupServer();

  beforeAll(() => {
    server.listen({ onUnhandledRequest: "error" });
  });
  beforeEach(() => {
    jest.mocked(track).mockClear();
    server.use(http.get(MANIFEST_URL, () => HttpResponse.json(manifest)));
  });
  afterEach(async () => {
    server.resetHandlers();
    cleanup();
    for (const store of stores.splice(0)) {
      await Promise.all(store.dispatch(avatarApi.util.getRunningQueriesThunk()));
      store.dispatch(avatarApi.util.resetApiState());
    }
  });
  afterAll(() => {
    server.close();
  });

  it("does not read the catalogue while the picker is closed", async () => {
    const requested = jest.fn();
    server.use(
      http.get(MANIFEST_URL, () => {
        requested();
        return HttpResponse.json(manifest);
      }),
    );

    const { result, rerender } = renderPicker(undefined, false);
    await new Promise(resolve => setTimeout(resolve, 50));
    expect(requested).not.toHaveBeenCalled();
    expect(result.current.status).toBe("loading");

    rerender({ isOpen: true });

    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(requested).toHaveBeenCalledTimes(1);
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

  it("labels the options, the groups and the preview", async () => {
    const { result } = await renderReadyPicker();

    expect(result.current.iconRows.flat().find(icon => icon.id === "beer")?.label).toBe("Beer");
    expect(result.current.colors.find(color => color.id === "yellow")?.label).toBe("Yellow");
    expect(result.current.iconsGroupLabel).toBe("Avatar icons");
    expect(result.current.colorsGroupLabel).toBe("Avatar colours");
    expect(result.current.previewAlt).toBe("Avatar preview");
  });

  it("names an icon after its id, whatever the catalogue lists", async () => {
    const { result } = await renderReadyPicker();

    expect(result.current.iconRows.flat().find(icon => icon.id === "kite")?.label).toBe("Kite");
  });

  it("selects the saved icon and colour", async () => {
    const { result } = await renderReadyPicker(mockAvatar({ icon: "beer", color: "yellow" }));

    expect(result.current.iconRows.flat().find(icon => icon.isSelected)?.id).toBe("beer");
    expect(result.current.colors.find(color => color.isSelected)?.id).toBe("yellow");
  });

  it("selects the default avatar when the saved ids are not in the catalogue", async () => {
    const { result } = await renderReadyPicker(mockAvatar({ icon: "robot", color: "pink" }));

    expect(result.current.iconRows.flat().find(icon => icon.isSelected)?.id).toBe("user");
    expect(result.current.colors.find(color => color.isSelected)?.id).toBe("black");
  });

  it("updates the preview without saving", async () => {
    const { result, store } = await renderReadyPicker();

    act(() => result.current.onSelectIcon(AvatarIconIdSchema.parse("beer")));
    act(() => result.current.onSelectColor(AvatarColorIdSchema.parse("yellow")));

    expect(result.current.previewUrl).toMatch(/\/yellow\/beer\.png$/);
    expect(selectAvatar(store.getState())).toEqual({ icon: "user", color: "black" });
  });

  it("saves the draft, tracks it and closes on apply", async () => {
    const { result, store, onClose } = await renderReadyPicker();

    act(() => result.current.onSelectIcon(AvatarIconIdSchema.parse("beer")));
    act(() => result.current.onSelectColor(AvatarColorIdSchema.parse("yellow")));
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

    act(() => result.current.onSelectIcon(AvatarIconIdSchema.parse("beer")));
    act(() => result.current.onClose());

    expect(selectAvatar(store.getState())).toEqual({ icon: "user", color: "black" });
    expect(result.current.previewUrl).toMatch(/\/black\/user\.png$/);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("discards the draft when the picker is closed from outside", async () => {
    const { result, rerender, onClose } = await renderReadyPicker();

    act(() => result.current.onSelectIcon(AvatarIconIdSchema.parse("beer")));
    rerender({ isOpen: false });
    rerender({ isOpen: true });

    expect(result.current.previewUrl).toMatch(/\/black\/user\.png$/);
    expect(onClose).not.toHaveBeenCalled();
  });

  it("reports an error and loads the catalogue again on retry", async () => {
    server.use(http.get(MANIFEST_URL, () => new HttpResponse(null, { status: 503 })));
    const { result } = renderPicker();
    await waitFor(() => expect(result.current.status).toBe("error"));
    expect(result.current.errorLabel).toBe("The icons could not be loaded");

    server.use(http.get(MANIFEST_URL, () => HttpResponse.json(manifest)));
    act(() => result.current.onRetry());

    await waitFor(() => expect(result.current.status).toBe("ready"));
  });
});
