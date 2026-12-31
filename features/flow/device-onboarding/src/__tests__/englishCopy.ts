/** The English wording of the keys this package uses, copied from the mobile catalog. */
export const englishCopy = {
  common: {
    close: "Close",
    retry: "Retry",
  },
  deviceIntentExecutor: {
    initialization: {
      cta: {
        contactLedgerSupport: "Contact Ledger support",
      },
      retryable: {
        userRefused: {
          title: "Operation rejected on Ledger device",
        },
      },
    },
  },
  deviceOnboarding: {
    checks: {
      checking: {
        cta: "Checking...",
        description:
          "This is a cryptographic test that confirms the Ledger OS installed on this device is authentic.",
        title: "Ledger Genuine Check",
      },
      close: "Close",
      idle: {
        cta: "Start Genuine Check",
        description:
          "This cryptographic check verifies the authenticity of Ledger OS™ installed on this device.",
        title: "Ledger Genuine Check",
      },
      network: {
        description:
          "Check your internet connection. Contact Ledger Support if the problem continues.",
        title: "Network error",
      },
      succeeded: {
        cta: "Continue",
        genuineTitle: "Ledger OS is authentic but not up to date",
        title: "Ledger OS is authentic and up to date",
      },
      synchronizing: {
        title: "Synchronizing...",
      },
      updating: {
        description:
          "Install the latest Ledger OS now, or skip it and finish checking your device.",
        installCta: "Install Ledger OS update",
        skipCta: "Skip Ledger OS update",
        title: "Ledger OS update available",
      },
    },
    continueOnDevice: {
      description: "Follow the instructions displayed on your Secure Screen.",
      title: "Continue on your {{productName}}",
    },
    syncOffer: {
      activate: "Activate",
      description:
        "Keep your balance and portfolio in sync when switching phones or using a computer.",
      learnMore: "Learn more",
      skip: "Skip for now",
      success: {
        cta: "Continue",
        title: "Sync complete",
      },
      title: "Sync your wallet",
    },
    recover: {
      restore: {
        cta: "Continue to Ledger Recover",
        description:
          "You’ll sign in with your Ledger Recover credentials to complete your restore.",
        identity: "Ledger Recover will verify your identity to unlock your restore",
        phrase:
          "Once verified, your Secret Recovery Phrase will be securely restored to your device",
        title: "Continuing with Ledger Recover",
      },
    },
    karaoke: {
      clickToContinue: "Click to continue",
      recover: {
        description:
          "Physical recovery sheets get lost or damaged. Ledger Recover keeps an encrypted backup linked to your identity.",
        encryptedBackup: "Especially an encrypted backup.",
        price:
          "Service provided by Coincover. First month free then $9.99/month. Cancel anytime. T&Cs apply.",
        protect: "Start your free trial",
        sheet: {
          identity: {
            description: "Your face and ID are the key to unlock a restore.",
            title: "Protected by your identity",
          },
          legacy: {
            description: "Restore your entire wallet with your ID and a Ledger device.",
            title: "Recover anytime, anywhere",
          },
          remindLater: "Remind me later",
          security: {
            description: "Keys encrypted and split into three pieces securely stored.",
            title: "Enhanced digital security",
          },
          start: "Get started now (~10min)",
          title: "How does Ledger Recover work?",
        },
        skip: "Skip for now",
        thereWhenYouNeedIt: "A backup that’s there when you need it.",
        title: "Restore access to your wallet with Ledger Recover",
        tooManyBackups: "There’s no such thing as too many backups.",
      },
      intro: {
        cta: "Start Genuine Check",
        keysStayWithYou: "Now, let’s make it yours.",
        nothingMoves: "First, a quick Genuine Check.",
        setUp: "It cryptographically verifies your Ledger OS™ authenticity.",
        takeControl: "Your Ledger device is connected.",
      },
      success: {
        allSet: "You’re in control.",
        cta: "Start exploring",
        ready: "You’re all set.",
        timeToExplore: "Time to explore your portfolio.",
        walletReady: "Your wallet is ready.",
      },
      tapToContinue: "Tap to continue",
    },
    quitConfirmation: {
      steps: {
        checks: "Genuine & OS check",
        intro: "Introduction",
        name: "Device name",
        pin: "PIN",
        restore: "Restore access",
        security: "Security setup",
        setupChoice: "Setup choice",
      },
    },
    setup: {
      title: "Continue on your Ledger device",
      checks: {
        title: "Ledger Genuine Check",
        description: "Verifying your device…",
        successDescription: "Ledger OS checked and up to date",
        notUpToDateDescription: "Ledger OS checked but not up to date",
      },
      genuine: {
        title: "Ledger Genuine Check",
        description: "Verifying your device…",
        successDescription: "Ledger OS checked.",
      },
      osCheck: {
        title: "Ledger OS version check",
        description: "Checking...",
      },
      naming: {
        title: "Device name",
        description: "Give your {{productName}} a unique name",
      },
      pin: {
        title: "PIN creation",
        description: "It prevents unwanted access",
      },
      setupChoice: {
        title: "Set up choice",
      },
      security: {
        title: "Security setup",
        description: "Secret Recovery Phrase",
        recoveryKeyDescription: "Recovery Key",
      },
      restore: {
        title: "Restore access",
        recoveryPhraseDescription: "Secret Recovery Phrase",
      },
      info: {
        cards: {
          setupChoice: "Set up or restore?",
          recoveryPhrase: "What’s a Secret Recovery Phrase?",
          restoreChoice: "Choose a backup to restore from",
          recoveryKey: "What’s a Recovery Key?",
          restoreRecoveryKey: "What’s a Ledger Recovery Key?",
        },
        faq: "View complete FAQ",
        setupChoice: {
          title: "Set up or restore?",
          newDevice: {
            title: "Set up as a new Ledger device",
            description:
              "It generates your Secret Recovery Phrase. Choose if you don’t already have one.",
          },
          restore: {
            title: "Restore from backup",
            description:
              "Restore using an existing backup: Secret Recovery Phrase, Recovery Key, or Ledger Recover.",
            descriptionWithoutRecoveryKey:
              "Restore using an existing backup: Secret Recovery Phrase or Ledger Recover.",
          },
        },
        recoveryPhrase: {
          title: "Secret Recovery Phrase",
          description:
            "Your Secret Recovery Phrase is a unique list of 24 words generated securely by your Ledger device. It is a backup of your wallet and can restore access to your accounts if your device is lost, damaged, or replaced.",
        },
        restoreChoice: {
          recoveryPhrase: {
            title: "Secret Recovery Phrase",
            description: "Use the 12, 18 or 24 words you saved when setting up your wallet.",
          },
          recoveryKey: {
            title: "Ledger Recovery Key",
            description: "Use your offline, PIN-protected card to restore with a tap.",
          },
          recover: {
            title: "Ledger Recover subscription",
            description: "Verify your identity through your active subscription to restore access.",
          },
        },
        recoveryKey: {
          title: "Ledger Recovery Key",
          description:
            "Keep a private spare key to your wallet. Your Secret Recovery Phrase is encrypted and backed up completely offline on a PIN-protected card, so you can restore access with a tap if your Ledger device is lost, damaged or replaced.",
          inTheBox: "A Recovery Key is included in the box of your device.",
          learnHowToUse: "Learn how to use",
        },
      },
      connection: {
        reconnecting: {
          title: "Reconnecting to your {{productName}}",
          description: "Keep your {{productName}} on, unlocked and close to your phone.",
        },
        failed: {
          title: "Couldn't connect to {{productName}}",
          description:
            "Make sure your {{productName}} is on, unlocked and close to your phone, then try again.",
          retryCta: "Try again",
          helpCta: "Get help",
        },
      },
      updateOffer: {
        title: "Ledger OS update is ready",
        versions: "OS {{current}} → OS {{available}}",
        description:
          "A quick update gives you the latest security improvements, new features, and a smoother experience.",
        updateCta: "Update Ledger OS™",
        skip: {
          title: "Skip this Ledger OS update?",
          description:
            "Without this update, you won’t benefit from the latest security fixes and improvements.",
          updateCta: "Update now",
          skipCta: "Skip anyway",
        },
      },
    },
  },
  earlySecurityCheck: {
    firmwareUpdateAvailableDrawer: {
      description:
        "Update your {{productName}} to benefit from the latest security and functionality.",
      descriptionVersion: "Version {{firmwareVersion}}",
      title: "{{productName}} OS update available",
      updateCta: "Update now",
    },
    genuineCheckErrorDrawer: {
      cancelCta: "Cancel set up",
      description: "An error occurred while running the Ledger Genuine Check on {{productName}}.",
      notFoundEntity: {
        description:
          'You must first disable "My Ledger Provider" setting. To disable it, open Ledger Wallet "Settings", select "Experimental features", and then toggle off "My Ledger provider".',
        descriptionNewSettings:
          'You must first disable "My Ledger Provider" setting. To disable it, open Ledger Wallet "Settings", select "Debug", then "Configuration", and then set "My Ledger provider" back to 1.',
        settingsCta: "Go to settings",
        title: "Initiate Ledger Genuine Check again",
      },
      retryCta: "Try again",
      title: "Ledger Genuine Check error",
    },
    genuineCheckNonGenuineDrawer: {
      description: "This {{productName}} is not safe to use. Please contact Ledger Support.",
      supportCta: "Contact Ledger Support",
      title: "This {{ productName }} failed the Ledger Genuine Check",
    },
  },
  onboardingAppInstall: {
    cancelled: {
      installCTA: "Install now",
      skipCTA: "I'll do this later",
      subtitle:
        "{{productName}} needs blockchain apps to approve your crypto and NFT transactions.",
      title: "App installation was cancelled on {{productName}}",
    },
    default: {
      title: "{{ productName }} has its own apps. You need them to transact.",
    },
    locked: {
      installCTA: "Restart installation",
      subtitle: "Unlock your {{productName}} and restart the installation.",
      title: "Your {{productName}} is locked",
    },
    progress: {
      app: "{{appName}} app",
      installed: "Installed",
      installing: "Installing...",
      progress: "Stay in Ledger Wallet while apps are installing.",
      queued: "Queued",
      skipped: "Not yet available for {{ productName }}",
    },
  },
} as const;
