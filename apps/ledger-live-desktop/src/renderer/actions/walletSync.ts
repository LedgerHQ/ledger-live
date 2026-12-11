import { ChangeFlowPayload } from "../reducers/walletSync";

export function setFlow(payload: ChangeFlowPayload) {
  return {
    type: "WALLET_SYNC_CHANGE_FLOW",
    payload,
  };
}

export function setDrawerVisibility(payload: boolean) {
  return {
    type: "WALLET_SYNC_CHANGE_DRAWER_VISIBILITY",
    payload,
  };
}

export function resetWalletSync() {
  return {
    type: "WALLET_SYNC_RESET",
  };
}

export function setQrCodePinCode(payload: string | null) {
  return {
    type: "WALLET_SYNC_CHANGE_QRCODE_PINCODE",
    payload,
  };
}
