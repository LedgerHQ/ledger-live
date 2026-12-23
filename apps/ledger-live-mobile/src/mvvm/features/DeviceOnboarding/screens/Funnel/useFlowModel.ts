import { useNavigation, type NavigationProp, type ParamListBase } from "@react-navigation/native";
import { ledgerToDmkDeviceIdMap } from "@ledgerhq/live-dmk-shared";
import type {
  FlowModel,
  PowerOnSheetSlotProps,
  UnlockSheetSlotProps,
} from "@features/flow-device-onboarding";
import { useCompleteSeededOnboarding } from "LLM/features/DeviceOnboarding/hooks/useCompleteSeededOnboarding";
import { toOnboardingDevice } from "LLM/features/DeviceOnboarding/ports/onboardingDevice";
import type { PowerOnSheetProps } from "LLM/features/DeviceOnboarding/components/PowerOnSheet";
import type { DeviceUnlockSheetProps } from "LLM/features/DeviceOnboarding/types";
import { resetToPortfolio } from "LLM/features/DeviceOnboarding/utils/exitActions";
import type { DeviceOnboardingFunnelModel } from "./funnelModel";

function toUnlockSheet(sheet: DeviceUnlockSheetProps | null): UnlockSheetSlotProps | null {
  if (!sheet) return null;
  return {
    deviceModelId: ledgerToDmkDeviceIdMap[sheet.deviceModelId],
    deviceName: sheet.deviceName,
  };
}

function toPowerOnSheet(sheet: PowerOnSheetProps | null): PowerOnSheetSlotProps | null {
  if (!sheet) return null;
  return {
    deviceModelId: ledgerToDmkDeviceIdMap[sheet.deviceModelId],
    deviceName: sheet.deviceName,
    onQuit: sheet.onQuit,
  };
}

/** The funnel model with the app's device and screen types, as the flow package draws it. */
export function useFlowModel(
  model: DeviceOnboardingFunnelModel,
): FlowModel | Extract<DeviceOnboardingFunnelModel, { status: "deviceBusy" }> {
  const navigation = useNavigation<NavigationProp<ParamListBase>>();
  const wasReadOnlyAtEntry =
    model.status === "unseededSuccessKaraoke"
      ? model.unseededSuccessKaraoke.wasReadOnlyAtEntry
      : false;
  const completeOnboarding = useCompleteSeededOnboarding(wasReadOnlyAtEntry);

  switch (model.status) {
    case "unseededIntroKaraoke": {
      const { deviceModelId, ...props } = model.unseededIntroKaraoke;
      return {
        ...model,
        unseededIntroKaraoke: { ...props, deviceModelId: ledgerToDmkDeviceIdMap[deviceModelId] },
        unlockSheet: toUnlockSheet(model.unlockSheet),
      };
    }
    case "unseededSuccessKaraoke":
      return {
        ...model,
        unseededSuccessKaraoke: {
          onDone: () => {
            model.unseededSuccessKaraoke.onDone?.();
            completeOnboarding();
            resetToPortfolio(navigation);
          },
        },
      };
    case "checks": {
      const { device, ...checks } = model.checks;
      return {
        ...model,
        checks: { ...checks, device: toOnboardingDevice(device) },
        unlockSheet: toUnlockSheet(model.unlockSheet),
        powerOnSheet: toPowerOnSheet(model.powerOnSheet),
      };
    }
    case "setup": {
      const { device, ...setup } = model.setup;
      return {
        ...model,
        setup: { ...setup, device: toOnboardingDevice(device) },
        unlockSheet: toUnlockSheet(model.unlockSheet),
        powerOnSheet: toPowerOnSheet(model.powerOnSheet),
      };
    }
    case "recoverRestore":
      return { ...model, unlockSheet: toUnlockSheet(model.unlockSheet) };
    default:
      return model;
  }
}
