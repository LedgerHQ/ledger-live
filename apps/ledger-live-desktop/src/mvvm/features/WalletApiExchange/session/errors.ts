export class DrawerClosedError extends Error {
  override name = "DrawerClosedError";
  constructor() {
    super("User closed the drawer");
  }
}

export class ExchangeDeviceBusy extends Error {
  override name = "DeviceBusy";
  constructor() {
    super("Another Wallet API request is using the device");
  }
}
