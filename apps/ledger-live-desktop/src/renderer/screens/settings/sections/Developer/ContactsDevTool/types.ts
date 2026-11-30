import type { Feature } from "@shared/feature-flags";
import type { ContactsFeatureParams, ContactsFeatureValue } from "@features/platform-contacts";

export interface ContactsDevToolContentProps {
  readonly expanded: boolean;
}

export interface ContactsDevToolViewModel {
  readonly featureFlag: ContactsFeatureValue | null;
  readonly isEnabled: boolean;
  readonly params: ContactsFeatureParams;
  readonly customFamiliesInput: string;
  readonly hasDismissedFeatureIntroduction: boolean;
  readonly handleToggleEnabled: () => void;
  readonly handleToggleNewBadge: () => void;
  readonly handleToggleFeatureIntroductionDismissed: () => void;
  readonly handleSetEligibleAddressFamilies: (families: readonly string[]) => void;
  readonly setCustomFamiliesInput: (value: string) => void;
  readonly handleApplyCustomFamilies: () => void;
  readonly excludedCurrencyIdsInput: string;
  readonly setExcludedCurrencyIdsInput: (value: string) => void;
  readonly handleApplyExcludedCurrencyIds: () => void;
  readonly handleLoadPopulatedContacts: () => void;
  readonly handleLoadFromSendHistory: () => void;
  readonly handleResetContacts: () => void;
  readonly handleResetOverride: () => void;
}

export interface FeatureParamRowProps<T extends string> {
  readonly paramKey: T;
  readonly switchName?: string;
  readonly label: string;
  readonly isEnabled: boolean;
  readonly isSelected: boolean;
  readonly onToggle: () => void;
}

export interface FeatureFlagPreviewProps {
  readonly featureFlag: Feature | null;
}

export interface MainFeatureToggleProps {
  readonly flagName: string;
  readonly switchName: string;
  readonly isEnabled: boolean;
  readonly onToggle: () => void;
}
