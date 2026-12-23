import React from "react";
import { render, screen as rtlScreen } from "@tests/test-renderer";
import { DeviceModelId } from "@ledgerhq/types-devices";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import { trackPage } from "@shared/analytics";
import { SigningBody } from "./SigningBody";

const mockedTrackPage = jest.mocked(trackPage);

const device: Device = {
  deviceId: "device-1",
  modelId: DeviceModelId.europa,
  wired: false,
};

const trackingProperties = {
  flow: "send",
  newSendFlow: true,
  blockchain: "Ethereum",
  currency: "ETH",
  currency_id: "ethereum",
} as const;

type SigningBodyPropsForTest = React.ComponentProps<typeof SigningBody>;

function renderSigningBody(
  status: Record<string, unknown>,
  onError = jest.fn(),
  mapResult: (status: Record<string, unknown>) => unknown = () => null,
) {
  const action = {
    useHook: () => status,
    mapResult,
  } as unknown as SigningBodyPropsForTest["action"];

  // Rendered with no SendFlowProvider / SendFlowTrackingProvider on purpose: in the app this
  // component lives inside the bottom-sheet portal, which mounts outside the send-flow tree.
  return render(
    <SigningBody
      device={device}
      action={action}
      request={{} as SigningBodyPropsForTest["request"]}
      onResult={jest.fn()}
      onError={onError}
      onClose={jest.fn()}
      trackingProperties={trackingProperties}
      recipientType="contact"
    />,
  );
}

describe("SigningBody", () => {
  beforeEach(() => {
    mockedTrackPage.mockClear();
  });

  it("renders without the send-flow providers in the tree", () => {
    expect(() => renderSigningBody({ deviceSignatureRequested: false })).not.toThrow();
    expect(rtlScreen.getByTestId("send-signature-loading")).toBeVisible();
  });

  it("tracks a device refusal from the props instead of the send-flow context", () => {
    renderSigningBody({
      deviceSignatureRequested: false,
      transactionSignError: { name: "UserRefusedOnDevice" },
    });

    expect(mockedTrackPage).toHaveBeenCalledWith({
      category: "Modal send - action rejected",
      props: {
        ...trackingProperties,
        recipientType: "contact",
      },
    });
  });

  it("reports the displayed signature error", () => {
    const onError = jest.fn();
    const error = { name: "LockedDeviceError" };

    renderSigningBody({ deviceSignatureRequested: false, error }, onError);

    expect(onError).toHaveBeenCalledWith(error);
  });

  it("keeps read-only mode when the device rejects the signature", () => {
    const { store } = renderSigningBody(
      { deviceSignatureRequested: false, transactionSignError: { name: "UserRefusedOnDevice" } },
      jest.fn(),
      status => ({ transactionSignError: status.transactionSignError }),
    );

    expect(store.getState().settings.readOnlyModeEnabled).toBe(true);
  });

  it("exits read-only mode once the transaction is signed", () => {
    const { store } = renderSigningBody({ deviceSignatureRequested: false }, jest.fn(), () => ({
      signedOperation: {},
      device,
    }));

    expect(store.getState().settings.readOnlyModeEnabled).toBe(false);
  });

  it("exits read-only mode when the app is already opened on the device", () => {
    const { store } = renderSigningBody({ deviceSignatureRequested: false, opened: true });

    expect(store.getState().settings.readOnlyModeEnabled).toBe(false);
  });
});
