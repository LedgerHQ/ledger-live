import { useFeature } from "@features/platform-feature-flags";
import type { Features } from "@shared/feature-flags";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import { useMemo } from "react";
import semver from "semver";

export function getVersionedRedirects(
  stakeProgramsFeature: Features["stakePrograms"],
  appVersion: string,
): Features["stakePrograms"] {
  const { list, redirects, versions } = stakeProgramsFeature.params ?? {};
  if (!versions || versions.length === 0) {
    return {
      enabled: stakeProgramsFeature.enabled,
      params: {
        list: list || [],
        redirects: redirects || {},
      },
    };
  }

  const versionKey = "desktop_version";

  const sortedVersions = [...versions].sort((a, b) => {
    const aMin = semver.minVersion(a[versionKey] || "0.0.0");
    const bMin = semver.minVersion(b[versionKey] || "0.0.0");

    if (!aMin || !bMin) return 0;

    return semver.compare(aMin, bMin);
  });

  const applicableVersion = sortedVersions.find(versionEntry => {
    const entryVersion = versionEntry[versionKey];
    if (!entryVersion) return false;
    return semver.satisfies(appVersion, entryVersion, { includePrerelease: true });
  });

  const versionSpecificRedirects = applicableVersion ? applicableVersion.redirects : {};

  return {
    enabled: stakeProgramsFeature.enabled,
    params: {
      list: list || [],
      redirects: { ...redirects, ...versionSpecificRedirects },
    },
  };
}

const SOLANA_CURRENCY_ID = "solana";
const EARN_PLATFORM_IDS: ReadonlySet<string> = new Set([
  "earn",
  "earn-stg",
  "earn-prd-eks",
  "earn-stg-eks",
]);

function withSolanaEarnDeposit(
  stakePrograms: Features["stakePrograms"],
): Features["stakePrograms"] {
  const list = stakePrograms.params?.list ?? [];
  const redirects = stakePrograms.params?.redirects ?? {};
  const configured = redirects[SOLANA_CURRENCY_ID];
  const earn =
    configured && EARN_PLATFORM_IDS.has(configured.platform)
      ? configured
      : { platform: "earn" as const, name: "Earn" };
  const deposit = {
    ...earn,
    queryParams: { ...earn.queryParams, intent: "deposit", cryptoAssetId: SOLANA_CURRENCY_ID },
    opensEarnWithoutManifest: true,
  };

  return {
    ...stakePrograms,
    params: { list, redirects: { ...redirects, [SOLANA_CURRENCY_ID]: deposit } },
  };
}

function withoutSolanaEarnRedirect(
  stakePrograms: Features["stakePrograms"],
): Features["stakePrograms"] {
  const { params } = stakePrograms;
  if (params?.redirects?.[SOLANA_CURRENCY_ID]?.platform !== "earn") {
    return stakePrograms;
  }

  const redirects = Object.fromEntries(
    Object.entries(params.redirects).filter(([currencyId]) => currencyId !== SOLANA_CURRENCY_ID),
  );
  return { ...stakePrograms, params: { ...params, redirects } };
}

/**
 * Hook that provides version-aware stake program features
 * This wrapper handles the versioned redirects logic and returns a standard Features["stakePrograms"] object
 * @returns Features["stakePrograms"] object with the appropriate redirects for the current app version
 */
export const useVersionedStakePrograms = (): Features["stakePrograms"] | null => {
  const rawStakePrograms = useFeature("stakePrograms");
  const isSolStakingEnabled = useFeature("ptxEarnSolStaking")?.enabled ?? false;

  const appVersion = LiveConfig.instance.appVersion || "0.0.0";
  return useMemo(() => {
    if (!rawStakePrograms) {
      return null;
    }

    const versioned = getVersionedRedirects(rawStakePrograms, appVersion);
    return isSolStakingEnabled
      ? withSolanaEarnDeposit(versioned)
      : withoutSolanaEarnRedirect(versioned);
  }, [rawStakePrograms, appVersion, isSolStakingEnabled]);
};
