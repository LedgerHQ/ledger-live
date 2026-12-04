import { useSelector } from "react-redux";
import {
  AmountStrSchema,
  selectAccountAssetBalance,
  type WithAccountBalances,
} from "@domain/entity-account-balance";
import {
  selectAccountTronResources,
  type AccountFamilyTronState,
} from "@domain/entity-account-family-tron";
import { useAccountData } from "@features/platform-account-data";
import { EMPTY_FIGURE, useCoinUIHost, type CoinUIAccountProps } from "@features/platform-coin-ui";
import { TRON_ASSET_ID } from "./tronAssetId";
import type { TronBalanceSummary } from "./types";

type RootState = WithAccountBalances & { accountFamilyTron: AccountFamilyTronState };

const ZERO = BigInt(0);

const figure = (units: string | undefined) =>
  units !== undefined && BigInt(units) > ZERO ? units : EMPTY_FIGURE;

/** Reads the balance and the Tron resources of the account; null on a token. */
export function useTronBalanceSummary(
  { accountUUID, tokenId }: CoinUIAccountProps,
  { discreet = false }: { discreet?: boolean } = {},
): TronBalanceSummary | null {
  const format = useCoinUIHost().useFormatAmount();
  const readableUUID = tokenId ? undefined : accountUUID;
  const nativeBalance = useSelector((state: RootState) =>
    selectAccountAssetBalance(state, accountUUID, TRON_ASSET_ID),
  );
  const resources = useSelector((state: RootState) =>
    selectAccountTronResources(state, accountUUID),
  );

  useAccountData("balance", readableUUID);
  useAccountData("tron:resources", readableUUID);

  if (tokenId) return null;

  const formatTrx = (units: bigint) =>
    format(TRON_ASSET_ID, AmountStrSchema.parse(String(units)), { discreet, showCode: true });
  const frozenUnits =
    nativeBalance && BigInt(nativeBalance.balance) - BigInt(nativeBalance.spendableBalance);

  return {
    available: nativeBalance ? formatTrx(BigInt(nativeBalance.spendableBalance)) : EMPTY_FIGURE,
    frozen:
      frozenUnits === undefined ? EMPTY_FIGURE : formatTrx(frozenUnits > ZERO ? frozenUnits : ZERO),
    bandwidth: figure(resources?.bandwidth),
    energy: figure(resources?.energy),
  };
}
