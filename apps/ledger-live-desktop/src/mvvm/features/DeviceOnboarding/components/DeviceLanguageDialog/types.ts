import type { DeviceConnectionParams, Intent } from "@features/platform-device-intent";
import type { InitializationInput } from "LLD/components/DeviceIntentExecutor";
import type { DeviceLanguageOffer } from "../../hooks/useDeviceLanguageStep";
import type {
  InstallLanguageIntentExtraProps,
  InstallLanguageIntentInput,
  InstallLanguageJobState,
} from "./installLanguageIntent";

export type DeviceLanguageDialogStep = "offer" | "installing";

export type DeviceLanguageDialogProps = DeviceLanguageOffer;

export type DeviceLanguageDialogViewProps = Readonly<{
  step: DeviceLanguageDialogStep;
  title: string;
  description: string;
  changeLabel: string;
  dontChangeLabel: string;
  onChange: () => void;
  onClose: () => void;
  executor: Readonly<{
    deviceConnectionParams: DeviceConnectionParams;
    deviceInitializationInput: InitializationInput;
    intent: Intent<
      InstallLanguageJobState,
      InstallLanguageIntentInput,
      InstallLanguageIntentExtraProps
    >;
    extraProps: InstallLanguageIntentExtraProps;
  }>;
}>;
