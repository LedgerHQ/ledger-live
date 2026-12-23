import type { Features } from "@shared/feature-flags";

type StakePrograms = Features["stakePrograms"];
type StakeRedirect = NonNullable<NonNullable<StakePrograms["params"]>["redirects"]>[string];

const SOLANA_CURRENCY_ID = "solana";
const EARN_PLATFORM_IDS: ReadonlySet<string> = new Set([
  "earn",
  "earn-stg",
  "earn-prd-eks",
  "earn-stg-eks",
]);

function withSolanaEarnDeposit(stakePrograms: StakePrograms): StakePrograms {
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

function withoutSolanaEarnRedirect(stakePrograms: StakePrograms): StakePrograms {
  const { params } = stakePrograms;
  if (params?.redirects?.[SOLANA_CURRENCY_ID]?.platform !== "earn") {
    return stakePrograms;
  }

  const redirects = Object.fromEntries(
    Object.entries(params.redirects).filter(([currencyId]) => currencyId !== SOLANA_CURRENCY_ID),
  );
  return { ...stakePrograms, params: { ...params, redirects } };
}

export function applySolanaEarnRedirect(
  stakePrograms: StakePrograms,
  isSolStakingEnabled: boolean,
): StakePrograms {
  return isSolStakingEnabled
    ? withSolanaEarnDeposit(stakePrograms)
    : withoutSolanaEarnRedirect(stakePrograms);
}

/** Query params of a redirect that opens Earn even when its manifest is missing, else `null`. */
export function getEarnDepositParams(
  redirect: StakeRedirect | null | undefined,
): Record<string, string> | null {
  return redirect && "opensEarnWithoutManifest" in redirect ? { ...redirect.queryParams } : null;
}
