export type DeviceAppRequirement = {
  readonly name: string;
  readonly minVersion?: string;
};

export interface DevicePort {
  /** Resolves once the app is installed (or updated to `minVersion`) and open on the device. */
  ensureApp(requirement: DeviceAppRequirement): Promise<void>;
}
