import React from "react";
import { I18nTestProvider } from "@shared/i18n/testing";
import { DEBUG_ENTRIES, DEBUG_SECTIONS } from "../model/debugCatalog";

const titlesOf = (nodes: readonly { id: string }[]) =>
  Object.fromEntries(nodes.map(({ id }) => [id, id]));

const resources = {
  en: {
    translation: {
      settings: {
        debug: {
          userId: { title: "User ID", copied: "Copied" },
          analyticsConsole: {
            title: "Allow analytics console",
            description: "Display and allow opening analytics console.",
          },
          themeToggle: {
            title: "Theme toggle",
            description: "Display a floating overlay to quickly switch themes.",
          },
          appJson: {
            title: "Load app.json",
            description: "Select an app.json file to import accounts and settings",
            button: "Browse",
            importing: "Importing...",
            invalidFileType: "Invalid file type. Expected a .json file.",
            importFailed: "Import failed: {{message}}",
            success_one: "Imported {{count}} account successfully.",
            success_other: "Imported {{count}} accounts successfully.",
            failed_one: "{{count}} account could not be loaded.",
            failed_other: "{{count}} accounts could not be loaded.",
          },
          recoverDeeplinks: {
            title: "Ledger Recover deeplinks environment",
            description:
              'Enable the production mode of the Legacy Recover Feature Flag to have access to prod deeplinks, in dev or staging builds (current env is "{{environment}}")',
            noEnvironment: "not set",
          },
          customLockScreen: {
            device: "Device",
            launch: "Test lock screen",
            tester: "Custom lock-screen tester",
            assets: "Graphical assets",
          },
          resetOnboardingState: {
            title: "Reset onboarding state",
            description: "Sets the app as if the onboarding was never completed",
          },
          skipOnboarding: {
            title: "Skip onboarding",
            description: "Sets the app as if the onboarding has been completed",
          },
          restoreSettings: "Restore all settings to their default values",
          forgetDevices: "Forget all seed devices",
          mockServerTransport: {
            title: "Mock server transport",
            description: "Connect to a device mock server instead of a physical device.",
          },
          jsThreadMonitor: {
            title: "JS thread monitor",
            description:
              "Toggle JS thread stall monitor overlay, showing thread responsiveness metrics.",
          },
          extendedAccountSearch: {
            title: "Extended account search",
            description: "Scan for accounts with erroneous derivation paths.",
          },
          forceProvider: {
            title: "My Ledger provider",
            description:
              "Changing the app provider in My Ledger may make it impossible to install apps.",
          },
          eip1559MinimumFeesGate: {
            title: "Deactivate EIP1559 minimum priority fee gate",
            description: "Allow a transaction to be sent without any minimum priority fee.",
          },
          eip1559PriorityFeeLowerGate: {
            title: "Custom priority fee gate",
            description: "Percentage of the estimated minimal priority fee allowed.",
          },
          eip1559BaseFeeMultiplier: {
            title: "Custom multiplier for the base fee",
            description: "Multiplier of the base fee in maxFeePerGas.",
            placeholder: "Between 0 and 10",
            apply: "Apply",
          },
          networkLogs: {
            title: "Enable network logs",
            description: "Enable network logs in the console.",
          },
          stepper: { decrease: "Decrease", increase: "Increase" },
          deviceOnboardingQa: {
            title: "Device onboarding (QA)",
            connect: "Connect",
            machineInputs: {
              offerSync: "Offer Ledger Sync",
              connectSeededDevice: "Connect a seeded device",
              connectUnseededDevice: "Connect an unseeded device",
            },
            applyExits: {
              label: "Apply exits",
              hint: "Off: the exit is only shown. On: the exit is applied by the host.",
            },
            exit: {
              title: "Last exit",
              none: "No exit yet",
              reason: "Reason",
              model: "Model",
              session: "Session",
            },
          },
          postOnboarding: {
            start: { button: "Start" },
            onboardingDate: { setButton: "Set", resetButton: "Reset" },
            recover: { button: "Apply" },
          },
          mockAccounts: {
            presets: {
              random: { button_other: "Generate {{count}} accounts" },
              empty: { button: "Generate empty account" },
              stablecoins: { button_other: "Generate {{count}} stablecoin accounts" },
              stocks: { button_other: "Generate {{count}} stock accounts" },
            },
            result: {
              success_one: "Generated {{count}} mock account.",
              error: "Failed to generate mock accounts.",
            },
          },
          lottie: {
            summary: "Showing '{{animationKey}}' for {{deviceModel}}",
            sameAnimationAs: "Same animation as {{animationKey}}",
          },
          removeAllAccounts: {
            title: "Remove all accounts",
            description: "Removes every account from the wallet.",
            button: "Remove",
            confirm: {
              title: "Remove all accounts?",
              description: "All accounts will be erased. There is no coming back from this.",
              confirm: "Remove",
              cancel: "Cancel",
            },
          },
          back: "Back",
          layout: { grid: "Grid", list: "List" },
          tags: { destructive: "Erases data" },
          search: {
            placeholder: "Search debug tools",
            empty: "No debug tool matches your search",
            category: "Category",
          },
          sections: titlesOf(DEBUG_SECTIONS),
          entries: titlesOf(DEBUG_ENTRIES),
        },
      },
    },
  },
};

export function I18nWrapper({ children }: Readonly<{ children: React.ReactNode }>) {
  return <I18nTestProvider resources={resources}>{children}</I18nTestProvider>;
}
