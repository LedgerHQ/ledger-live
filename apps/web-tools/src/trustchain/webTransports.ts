export const WEB_TRANSPORT_DEVICE_IDS = ["webhid", "webble"] as const;

export type WebTransportDeviceId = (typeof WEB_TRANSPORT_DEVICE_IDS)[number];

export const DEFAULT_WEB_TRANSPORT_DEVICE_ID: WebTransportDeviceId = "webhid";
