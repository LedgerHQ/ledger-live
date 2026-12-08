export class NoAcceptedDeviceModelError extends Error {
  override name = "NoAcceptedDeviceModelError";
  constructor() {
    super("Every device model is excluded, so no device can be selected");
  }
}

export class SetIntentDuringExecutionError extends Error {
  override name = "SetIntentDuringExecutionError";
  constructor() {
    super("SET_INTENT received during intent execution");
  }
}

export class ReinitializeDuringExecutionError extends Error {
  override name = "ReinitializeDuringExecutionError";
  constructor() {
    super("REINITIALIZE received during intent execution");
  }
}
