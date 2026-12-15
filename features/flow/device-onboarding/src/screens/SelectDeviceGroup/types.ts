export type DeviceGroup = "atom" | "touchscreen" | "nano";

export type SelectDeviceGroupScreenProps = Readonly<{
  /** The groups to list, in order. */
  groups: readonly DeviceGroup[];
  onContinue: (group: DeviceGroup) => void;
  onBack: () => void;
  onClose: () => void;
}>;

export type SelectDeviceGroupViewProps = Readonly<{
  title: string;
  continueLabel: string;
  backLabel: string;
  closeLabel: string;
  groups: readonly Readonly<{ group: DeviceGroup; label: string; image: string }>[];
  selectedGroup: DeviceGroup | null;
  onSelectGroup: (group: DeviceGroup) => void;
  onContinue: () => void;
  onBack: () => void;
  onClose: () => void;
}>;
