import { useCallback, useMemo } from "react";
import { useIsSettingHidden, type SettingsRowProps } from "@features/flow-settings";
import type { SettingsDebugLabels } from "../copy/useSettingsDebugLabels";
import type { SettingsDebugRowId } from "../model/debugVocabulary";
import type { SettingsDebugPort } from "../ports";

const FIRST_PROVIDER = 1;
const LAST_PROVIDER = 999;
const PERCENT = 100;
const MAX_BASE_FEE_MULTIPLIER = 10;
const BASE_FEE_MULTIPLIER_STEP = 0.1;

/** The Configuration rows that each read and write one env variable through the port. */
export function useEnvDebugRows(
  port: SettingsDebugPort,
  labels: SettingsDebugLabels,
): readonly Readonly<SettingsRowProps & { id: SettingsDebugRowId }>[] {
  const {
    values: {
      extendedAccountSearch,
      forceProvider,
      eip1559MinimumFeesGate,
      eip1559PriorityFeeLowerGate,
      eip1559BaseFeeMultiplier,
      networkLogs,
    },
    setValue,
  } = port;
  const isMyLedgerProviderHidden = useIsSettingHidden("myLedgerProvider");

  const onToggleExtendedAccountSearch = useCallback(
    (value: boolean) => setValue({ key: "extendedAccountSearch", value }),
    [setValue],
  );
  const onChangeForceProvider = useCallback(
    (value: number) => setValue({ key: "forceProvider", value }),
    [setValue],
  );
  const onToggleFeesGateDeactivated = useCallback(
    (isDeactivated: boolean) => setValue({ key: "eip1559MinimumFeesGate", value: !isDeactivated }),
    [setValue],
  );
  const onChangePriorityFeeLowerGate = useCallback(
    (percent: number) => setValue({ key: "eip1559PriorityFeeLowerGate", value: percent / PERCENT }),
    [setValue],
  );
  const onChangeBaseFeeMultiplier = useCallback(
    (value: number) => setValue({ key: "eip1559BaseFeeMultiplier", value }),
    [setValue],
  );
  const onToggleNetworkLogs = useCallback(
    (value: boolean) => setValue({ key: "networkLogs", value }),
    [setValue],
  );

  return useMemo(
    () => [
      ...(extendedAccountSearch === undefined
        ? []
        : [
            {
              id: "extendedAccountSearch" as const,
              title: labels.extendedAccountSearch.title,
              description: labels.extendedAccountSearch.description,
              trailing: {
                type: "toggle" as const,
                value: extendedAccountSearch,
                onToggle: onToggleExtendedAccountSearch,
              },
              testID: "settings-debug-extended-account-search",
            },
          ]),
      ...(isMyLedgerProviderHidden
        ? []
        : [
            {
              id: "forceProvider" as const,
              title: labels.forceProvider.title,
              description: labels.forceProvider.description,
              trailing: {
                type: "stepper" as const,
                value: forceProvider,
                min: FIRST_PROVIDER,
                max: LAST_PROVIDER,
                onValueChange: onChangeForceProvider,
                decrementLabel: labels.stepper.decrease,
                incrementLabel: labels.stepper.increase,
              },
              settingId: "myLedgerProvider" as const,
              testID: "settings-debug-force-provider",
            },
          ]),
      {
        id: "eip1559MinimumFeesGate",
        title: labels.eip1559MinimumFeesGate.title,
        description: labels.eip1559MinimumFeesGate.description,
        trailing: {
          type: "toggle",
          value: !eip1559MinimumFeesGate,
          onToggle: onToggleFeesGateDeactivated,
        },
        testID: "settings-debug-eip1559-minimum-fees-gate",
      },
      {
        id: "eip1559PriorityFeeLowerGate",
        title: labels.eip1559PriorityFeeLowerGate.title,
        description: labels.eip1559PriorityFeeLowerGate.description,
        trailing: {
          type: "stepper",
          value: Math.round(eip1559PriorityFeeLowerGate * PERCENT),
          min: 0,
          max: PERCENT,
          onValueChange: onChangePriorityFeeLowerGate,
          decrementLabel: labels.stepper.decrease,
          incrementLabel: labels.stepper.increase,
        },
        testID: "settings-debug-eip1559-priority-fee-lower-gate",
      },
      {
        id: "eip1559BaseFeeMultiplier",
        title: labels.eip1559BaseFeeMultiplier.title,
        description: labels.eip1559BaseFeeMultiplier.description,
        trailing: {
          type: "stepper",
          value: eip1559BaseFeeMultiplier,
          min: 0,
          max: MAX_BASE_FEE_MULTIPLIER,
          step: BASE_FEE_MULTIPLIER_STEP,
          onValueChange: onChangeBaseFeeMultiplier,
          decrementLabel: labels.stepper.decrease,
          incrementLabel: labels.stepper.increase,
        },
        testID: "settings-debug-eip1559-base-fee-multiplier",
      },
      {
        id: "networkLogs",
        title: labels.networkLogs.title,
        description: labels.networkLogs.description,
        trailing: { type: "toggle", value: networkLogs, onToggle: onToggleNetworkLogs },
        testID: "settings-debug-network-logs",
      },
    ],
    [
      labels,
      extendedAccountSearch,
      isMyLedgerProviderHidden,
      forceProvider,
      eip1559MinimumFeesGate,
      eip1559PriorityFeeLowerGate,
      eip1559BaseFeeMultiplier,
      networkLogs,
      onToggleExtendedAccountSearch,
      onChangeForceProvider,
      onToggleFeesGateDeactivated,
      onChangePriorityFeeLowerGate,
      onChangeBaseFeeMultiplier,
      onToggleNetworkLogs,
    ],
  );
}
