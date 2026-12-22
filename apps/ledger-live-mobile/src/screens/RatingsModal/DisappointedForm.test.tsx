import React from "react";
import { Platform } from "react-native";
import { DeviceModelId } from "@ledgerhq/devices";
import type { DeviceInfo } from "@ledgerhq/types-live";
import { render, withFlagOverrides } from "@tests/test-renderer";
import type { State } from "~/reducers/types";
import DisappointedForm from "./DisappointedForm";

const mockWebViewSources: Array<{ uri: string }> = [];

jest.mock("react-native-webview", () => ({
  __esModule: true,
  WebView: ({ source }: { source: { uri: string } }) => {
    mockWebViewSources.push(source);
    return null;
  },
}));

const TYPEFORM_URL = "https://form.typeform.com/to/abc123";
const EQUIPMENT_ID = "7c1e0f4a-3b52-4d1c-9a55-0f6b2f0e8d11";

const flags = withFlagOverrides({
  ratingsPrompt: { enabled: true, params: { typeform_url: TYPEFORM_URL } },
});

function renderForm(overrideInitialState: (state: State) => State) {
  mockWebViewSources.length = 0;
  render(
    <DisappointedForm setStep={jest.fn()} equipmentId={EQUIPMENT_ID} closeModal={jest.fn()} />,
    {
      overrideInitialState,
    },
  );
  return new URL(mockWebViewSources[0].uri);
}

const PLATFORM_VERSION = "18.1";

describe("DisappointedForm", () => {
  beforeAll(() => {
    Object.defineProperty(Platform, "Version", { value: PLATFORM_VERSION, configurable: true });
  });

  it("opens the form with the app, system, device and notifications context", () => {
    const url = renderForm(state => ({
      ...flags(state),
      settings: {
        ...state.settings,
        seenDevices: [
          {
            modelId: DeviceModelId.stax,
            deviceInfo: { version: "1.6.1" } as DeviceInfo,
            apps: [],
          },
        ],
      },
    }));

    expect(Object.fromEntries(url.searchParams)).toEqual({
      app_language: expect.any(String),
      platform_os: Platform.OS,
      platform_version: PLATFORM_VERSION,
      model_id: "stax",
      firmware_version: "1.6.1",
      equipment_id: EQUIPMENT_ID,
      notifications_allowed: expect.stringMatching(/^(true|false)$/),
      notifications_blacklisted: expect.any(String),
    });
    expect(url.hash).toMatch(/^#app_version=/);
  });
});
