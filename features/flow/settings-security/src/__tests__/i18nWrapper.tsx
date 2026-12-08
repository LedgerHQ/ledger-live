import React from "react";
import { I18nTestProvider } from "@shared/i18n/testing";

const resources = {
  en: {
    translation: {
      settings: {
        security: {
          hideBalance: {
            title: "Hide balance",
            description:
              "Hide amounts for all balances. You can also access it from your top main navigation.",
          },
          appLock: {
            title: "Password",
            description: "Set a password to open the app.",
          },
          changePassword: {
            title: "Change password",
            description: "Replace the password that opens the app.",
            action: "Change",
          },
          autoLock: {
            title: "Auto-lock",
            description: "Automatically lock Ledger Wallet when inactive.",
            options: {
              oneMinute: "1 minute",
              tenMinutes: "10 minutes",
              thirtyMinutes: "30 minutes",
              oneHour: "1 hour",
              never: "Never",
            },
          },
          biometrics: {
            description: "Use {{biometric}} to open the app.",
            disabledDescription: 'To enable {{biometric}}, turn on "Password".',
            kind: {
              faceId: "Face ID",
              touchId: "Touch ID",
              biometrics: "Biometrics",
            },
          },
          mevProtection: {
            title: "MEV protection",
            description: "Enable for more reliable transactions on Ethereum.",
            learnMore: "Learn more",
          },
          passwordDialog: {
            inputLabel: "Enter password",
            reveal: "Show password",
            hide: "Hide password",
            current: {
              title: "Change password",
              description: "Enter your current password.",
              submit: "Continue",
            },
            set: {
              title: "Enter password",
              description:
                "Data on your phone will be encrypted. If you lose this password, you'll need to restore your wallet.",
              submit: "Continue",
            },
            confirm: {
              title: "Confirm password",
              description:
                "Data on your phone will be encrypted. If you lose this password, you'll need to restore your wallet.",
              submit: "Confirm",
            },
            remove: {
              title: "Deactivate password",
              description: "Enter your password to deactivate it.",
              submit: "Continue",
            },
            errors: {
              mismatch: "Passwords don't match",
              incorrectPassword: "Incorrect password",
              failed: "Something went wrong. Please try again.",
            },
          },
        },
      },
    },
  },
};

export function I18nWrapper({ children }: Readonly<{ children: React.ReactNode }>) {
  return <I18nTestProvider resources={resources}>{children}</I18nTestProvider>;
}
