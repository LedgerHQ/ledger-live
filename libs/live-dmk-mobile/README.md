# live-dmk-mobile

> [!NOTE]
> **Status: STABLE** — Production-ready; API is considered stable.

Mobile-specific integration of the Ledger Device Management Kit (DMK) for Ledger Live Mobile. Provides React Native BLE and USB-C transport adapters, device discovery flows, and React hooks for hardware wallet communication on iOS and Android.

## What it does

- Implements the DMK `Transport` interface over React Native BLE (Bluetooth Low Energy) and USB-C
- Provides device discovery and pairing flows specific to mobile OS constraints
- Exposes React hooks for managing connection state in mobile screens
- Maps DMK transport errors to mobile-specific Ledger Live error types
- Includes utilities for platform-specific quirks (background BLE, permissions, etc.)

## Key exports / concepts

- `transport/` — BLE and USB transport adapters implementing the DMK interface
- `deviceConnectivity/` — mobile device discovery (BLE, USB and Speculos sources, BLE preflight checks) and the mobile discovery and connection error types
- `connectDevice/` — mobile connection orchestration for known devices
- `connectNewDevice/` — mobile connection orchestration for a device the user has not connected before. It discovers on RN_BLE and Speculos on iOS, and also on RN_HID on Android. It does not use RN_BLE on iOS simulators, nor on Android emulators in development builds. When a USB device is available, the device list shows only the available USB devices. Otherwise, it shows only the devices on the other transports. The dependencies that `connectNewDevice()` gives to the shared use case are also exported: `buildDiscoverySources`, `getDiscoveredDeviceKey`, `filterListedDevices`, `createConnectionError` and `buildMobileCompatDeviceId`
- `hooks/` — React hooks for device connection state
- `errors.ts` — mobile-specific error types extending DMK base errors
- `utils/` — platform helpers (permissions, reconnection logic)

## Usage context

Used exclusively by `apps/ledger-live-mobile`. Depends on `libs/live-dmk-shared` for shared interfaces and device-action logic. The desktop equivalent is `libs/live-dmk-desktop`.
