import type { SecurityLabels } from "./copy/useSecuritySettingsLabels";
import { getAppLockAction } from "./logic/appLock";
import { parseAutoLockTimeout } from "./logic/autoLock";
import type { SecurityPlatform, SecurityRow } from "./logic/securityRows";
import type { SecuritySettingsPort } from "./ports";
import type { SecurityRowViewProps } from "./Security.types";
import { trackAppLockToggle, trackHideBalanceToggle, trackMevProtectionToggle } from "./tracking";

type RowContext = Readonly<{
  port: SecuritySettingsPort;
  labels: SecurityLabels;
  openMevProtectionInfo: () => void;
  platform: SecurityPlatform;
  base: Pick<SecurityRowViewProps, "id" | "disabled" | "testID">;
}>;

type RowBuilder = (context: RowContext) => SecurityRowViewProps;

const ROW_BUILDERS: Readonly<Record<SecurityRow["id"], RowBuilder>> = {
  hideBalance: ({ port: { values, setValue }, labels, platform, base }) => ({
    ...base,
    ...labels.hideBalance,
    trailing: {
      type: "toggle",
      value: values.hideBalance,
      onToggle: value => {
        trackHideBalanceToggle(value, platform);
        setValue({ key: "hideBalance", value });
      },
    },
  }),

  appLock: ({ port: { values, requestAppLock }, labels, platform, base }) => ({
    ...base,
    ...labels.appLock,
    trailing: {
      type: "toggle",
      value: values.passwordSet,
      onToggle: () => {
        const action = getAppLockAction(values.passwordSet, "toggle");
        if (!action) return;
        trackAppLockToggle("appLock", !values.passwordSet, platform);
        requestAppLock(action);
      },
    },
  }),

  changePassword: ({ port: { values, requestAppLock }, labels, base }) => ({
    ...base,
    title: labels.changePassword.title,
    description: labels.changePassword.description,
    trailing: {
      type: "button",
      label: labels.changePassword.action,
      onSelect: () => {
        const action = getAppLockAction(values.passwordSet, "change");
        if (action) requestAppLock(action);
      },
    },
  }),

  autoLock: ({ port: { values, setValue }, labels, base }) => ({
    ...base,
    title: labels.autoLock.title,
    description: labels.autoLock.description,
    trailing: {
      type: "select",
      value: String(values.autoLockTimeout),
      options: labels.autoLock.options,
      onSelectOption: option => {
        const value = parseAutoLockTimeout(option);
        if (value !== null) setValue({ key: "autoLockTimeout", value });
      },
    },
  }),

  biometrics: ({ port: { values, setValue }, labels, platform, base }) => ({
    ...base,
    title: labels.biometrics.title,
    description: base.disabled
      ? labels.biometrics.disabledDescription
      : labels.biometrics.description,
    biometricKind: values.biometricKind ?? undefined,
    trailing: {
      type: "toggle",
      value: values.biometricsEnabled,
      onToggle: value => {
        trackAppLockToggle("biometrics", value, platform);
        setValue({ key: "biometricsEnabled", value });
      },
    },
  }),

  mevProtection: ({
    port: { values, setValue },
    labels,
    openMevProtectionInfo,
    platform,
    base,
  }) => ({
    ...base,
    title: labels.mevProtection.title,
    description: labels.mevProtection.description,
    descriptionLink: { label: labels.mevProtection.learnMore, onSelect: openMevProtectionInfo },
    trailing: {
      type: "toggle",
      value: values.mevProtection,
      onToggle: value => {
        trackMevProtectionToggle(value, platform);
        setValue({ key: "mevProtection", value });
      },
    },
  }),
};

/** What the View shows for one row: wording, current value and what a press does. */
export function toSecurityRowViewProps(
  { id, enabled }: SecurityRow,
  port: SecuritySettingsPort,
  labels: SecurityLabels,
  openMevProtectionInfo: () => void,
  platform: SecurityPlatform,
): SecurityRowViewProps {
  const base = { id, disabled: !enabled, testID: `setting-${id}` };
  return ROW_BUILDERS[id]({ port, labels, openMevProtectionInfo, platform, base });
}
