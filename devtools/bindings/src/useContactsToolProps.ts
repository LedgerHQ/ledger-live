import { useCallback, useMemo } from "react";
import { useDispatch } from "react-redux";
import type { DevToolsConfig } from "@devtools/registry";
import { setContacts } from "@domain/entity-contact";
import { mockContactsFromSendHistory, mockEmptyContacts } from "@domain/entity-contact/schema.mock";
import {
  CONTACTS_FEATURE_FLAG_KEYS,
  DEFAULT_ELIGIBLE_ADDRESS_FAMILIES,
  parseEligibleAddressFamiliesInput,
  parseExcludedCurrencyIdsInput,
  resolveContactsFeatureParams,
  updateContactsFeatureValue,
  type ContactsFeaturePlatform,
  type ContactsFeatureValuePatch,
} from "@features/platform-contacts/feature-flags";
import { useFeature } from "@features/platform-feature-flags";
import { setOverride } from "@shared/feature-flags";
import { createContactsDebugSamples } from "./contactsDebugSamples";

type ContactsToolProps = Extract<DevToolsConfig[number], { id: "contacts" }>["config"];

export type ContactsToolSendHistoryAccounts = Parameters<typeof mockContactsFromSendHistory>[0];

/** The introduction state and the accounts live in each app's own reducers: the host passes them. */
export type ContactsToolHost = Readonly<{
  accounts: ContactsToolSendHistoryAccounts;
  introductionDismissed: boolean;
  setIntroductionDismissed: (dismissed: boolean) => void;
}>;

const FAMILY_PRESETS: ContactsToolProps["families"]["presets"] = [
  { id: "evm-only", label: "EVM only", families: DEFAULT_ELIGIBLE_ADDRESS_FAMILIES },
];

export function useContactsToolProps(
  platform: ContactsFeaturePlatform,
  { accounts, introductionDismissed, setIntroductionDismissed }: ContactsToolHost,
): ContactsToolProps {
  const dispatch = useDispatch();
  const flagKey = CONTACTS_FEATURE_FLAG_KEYS[platform];
  const feature = useFeature(flagKey);
  const enabled = feature?.enabled === true;
  const params = useMemo(() => resolveContactsFeatureParams(feature?.params), [feature?.params]);

  const patchFlag = useCallback(
    (patch: ContactsFeatureValuePatch) =>
      dispatch(setOverride({ key: flagKey, value: updateContactsFeatureValue(feature, patch) })),
    [dispatch, flagKey, feature],
  );

  const setEnabled = useCallback((next: boolean) => patchFlag({ enabled: next }), [patchFlag]);
  const setNewBadge = useCallback(
    (newBadge: boolean) => patchFlag({ params: { newBadge } }),
    [patchFlag],
  );
  const setFamilies = useCallback(
    (families: readonly string[]) =>
      patchFlag({ params: { eligibleAddressFamilies: [...families] } }),
    [patchFlag],
  );
  const applyFamiliesInput = useCallback(
    (input: string) => setFamilies(parseEligibleAddressFamiliesInput(input)),
    [setFamilies],
  );
  const applyExcludedInput = useCallback(
    (input: string) =>
      patchFlag({ params: { excludedCurrencyIds: parseExcludedCurrencyIdsInput(input) } }),
    [patchFlag],
  );

  const actions = useMemo<ContactsToolProps["actions"]>(
    () => ({
      loadSamples: () => dispatch(setContacts(createContactsDebugSamples())),
      loadFromSendHistory: () => dispatch(setContacts(mockContactsFromSendHistory(accounts))),
      clearContacts: () => dispatch(setContacts(mockEmptyContacts())),
      restoreDefaults: () => dispatch(setOverride({ key: flagKey, value: undefined })),
    }),
    [dispatch, accounts, flagKey],
  );

  return useMemo(
    () => ({
      flag: {
        label: flagKey,
        enabled,
        setEnabled,
        value: { enabled, params: feature?.params ?? null },
      },
      newBadge: { value: params.newBadge, setValue: setNewBadge },
      families: {
        value: params.eligibleAddressFamilies,
        presets: FAMILY_PRESETS,
        setValue: setFamilies,
        applyInput: applyFamiliesInput,
      },
      excludedCurrencyIds: { value: params.excludedCurrencyIds, applyInput: applyExcludedInput },
      introductionDismissed: { value: introductionDismissed, setValue: setIntroductionDismissed },
      actions,
    }),
    [
      flagKey,
      enabled,
      setEnabled,
      feature?.params,
      params,
      setNewBadge,
      setFamilies,
      applyFamiliesInput,
      applyExcludedInput,
      introductionDismissed,
      setIntroductionDismissed,
      actions,
    ],
  );
}
