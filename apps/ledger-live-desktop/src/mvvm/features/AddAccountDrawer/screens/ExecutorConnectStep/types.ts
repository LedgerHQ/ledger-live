import type { ComponentType } from "react";
import type { Account } from "@ledgerhq/types-live";
import type { Device } from "@ledgerhq/live-common/hw/actions/types";
import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import type { AddAccountOnboardingStepProps } from "../../domain";
import type { AddAccountOnExecutorProps } from "../AddAccountOnExecutor/types";

export type ExecutorConnectStepProps = AddAccountOnExecutorProps & {
  readonly introAccepted: boolean;
  readonly onIntroAccepted: () => void;
};

export type ExecutorConnectStepViewModel =
  | {
      readonly kind: "onboarding";
      readonly Step: ComponentType<AddAccountOnboardingStepProps>;
      readonly currency: CryptoCurrency;
      readonly accounts: Account[];
      readonly sessionDevice?: Device;
      readonly onComplete: (accounts: Account[]) => void;
    }
  | {
      readonly kind: "intro";
      readonly Intro: ComponentType<{ onAllow: () => void; onCancel: () => void }>;
      readonly onAllow: () => void;
      readonly onCancel: () => void;
    }
  | {
      readonly kind: "executor";
      readonly executorProps: AddAccountOnExecutorProps;
    };
