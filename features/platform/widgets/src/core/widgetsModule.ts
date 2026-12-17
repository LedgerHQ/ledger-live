import { NativeModules } from "react-native";

export type InstalledWidget = Readonly<{ widget: string; size: string }>;

export type InstallChanges = Readonly<{
  added: readonly InstalledWidget[];
  removed: readonly InstalledWidget[];
}>;

type WidgetsModule = Readonly<{
  updateSettings: (
    enabled: boolean,
    ticker: string,
    countervalueId: string,
    isCrypto: boolean,
    fractionDigits: number,
    locale: string,
  ) => void;
  updateBalance: (snapshot: string) => void;
  syncInstalledWidgets: () => Promise<InstallChanges>;
}>;

export const getWidgetsModule = (): WidgetsModule | undefined => NativeModules.WidgetsModule;
