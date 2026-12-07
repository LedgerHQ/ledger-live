import React, { type ReactNode } from "react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Provider } from "react-redux";
import {
  render as rtlRender,
  renderHook as rtlRenderHook,
  userEvent,
} from "@testing-library/react-native";
import { I18nTestProvider } from "@shared/i18n/testing";
import type { DeviceOsUpdateState } from "@domain/entity-device-os-update";
import { OsUpdatePortsProvider } from "../hooks/OsUpdatePortsProvider";
import { createFakePorts, createTestStore } from "./fakes";
import type { OsUpdatePorts } from "../types/OsUpdatePorts";

// The flow owns no catalog: its English copy lives in Mobile's, which `lint:i18n-keys` checks.
const MOBILE_CATALOG = join(
  __dirname,
  "../../../../../apps/ledger-live-mobile/src/locales/en/common.json",
);
const { osUpdates } = JSON.parse(readFileSync(MOBILE_CATALOG, "utf8")) as { osUpdates: unknown };
const resources = { en: { translation: { osUpdates } } };

type Options = Readonly<{
  ports?: OsUpdatePorts;
  deviceOsUpdate?: Partial<DeviceOsUpdateState>;
}>;

function createWrapper({ ports = createFakePorts(), deviceOsUpdate: state }: Options) {
  const store = createTestStore(state);
  function Wrapper({ children }: Readonly<{ children: ReactNode }>) {
    return (
      <Provider store={store}>
        <I18nTestProvider resources={resources}>
          <OsUpdatePortsProvider ports={ports}>{children}</OsUpdatePortsProvider>
        </I18nTestProvider>
      </Provider>
    );
  }
  return { store, ports, Wrapper };
}

/** Renders with the flow providers: the store, the Mobile English copy and fake ports. */
export function render(ui: React.ReactElement, options: Options = {}) {
  const { store, ports, Wrapper } = createWrapper(options);
  const user = userEvent.setup();
  return { ...rtlRender(ui, { wrapper: Wrapper }), store, ports, user };
}

export function renderHook<Result>(hook: () => Result, options: Options = {}) {
  const { store, ports, Wrapper } = createWrapper(options);
  return { ...rtlRenderHook(hook, { wrapper: Wrapper }), store, ports };
}

export { createFakePorts, createTestStore, fakeDeviceModel } from "./fakes";
export { act, fireEvent, screen, waitFor } from "@testing-library/react-native";
