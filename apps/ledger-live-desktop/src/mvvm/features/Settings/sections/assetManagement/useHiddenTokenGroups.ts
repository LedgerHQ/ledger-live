import { useEffect, useState } from "react";
import { loadBlacklistedTokenSections } from "@ledgerhq/live-common/account/index";
import type { HiddenTokenGroup } from "@features/flow-settings-asset-management";
import { useSelector } from "LLD/hooks/redux";
import { blacklistedTokenIdsSelector } from "~/renderer/reducers/settings";

type BlacklistedTokenSections = Awaited<ReturnType<typeof loadBlacklistedTokenSections>>;

function toHiddenTokenGroups(sections: BlacklistedTokenSections): HiddenTokenGroup[] {
  return sections.map(({ parentCurrency, assets }) => ({
    network: { id: parentCurrency.id, name: parentCurrency.name },
    tokens: assets.map(({ id, name, ticker }) => ({ id, name, ticker })),
  }));
}

const NO_GROUPS: readonly HiddenTokenGroup[] = [];

/**
 * The hidden tokens of the legacy store, grouped by network as the legacy Accounts screen does.
 * Loads nothing while `enabled` is false, so other Settings pages make no token lookups.
 */
export function useHiddenTokenGroups(enabled: boolean): readonly HiddenTokenGroup[] {
  const hiddenTokenIds = useSelector(blacklistedTokenIdsSelector);
  const [groups, setGroups] = useState<readonly HiddenTokenGroup[]>(NO_GROUPS);

  useEffect(() => {
    if (!enabled) return;
    let mounted = true;
    loadBlacklistedTokenSections(hiddenTokenIds)
      .then(sections => {
        if (mounted) setGroups(toHiddenTokenGroups(sections));
      })
      .catch(error => {
        console.warn("Failed to load blacklisted tokens:", error);
        if (mounted) setGroups([]);
      });
    return () => {
      mounted = false;
    };
  }, [enabled, hiddenTokenIds]);

  return enabled ? groups : NO_GROUPS;
}
