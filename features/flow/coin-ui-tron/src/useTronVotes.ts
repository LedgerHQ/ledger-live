import { useSelector } from "react-redux";
import {
  selectAccountTronResources,
  type AccountFamilyTronState,
} from "@domain/entity-account-family-tron";
import { useAccountData } from "@features/platform-account-data";
import { useCoinUIHost, type CoinUIAccountProps } from "@features/platform-coin-ui";
import type { TronCoinUIHost } from "./host";
import { TRON_ASSET_ID } from "./tronAssetId";
import type { TronVotes } from "./types";

type RootState = { accountFamilyTron: AccountFamilyTronState };

const ZERO = BigInt(0);
const SR_THRESHOLD = 27;
const DAY_MS = 1000 * 60 * 60 * 24;

const daysSince = (isoDate: string | undefined) =>
  isoDate ? Math.floor((Date.now() - new Date(isoDate).getTime()) / DAY_MS) : 0;

const claimAvailableDate = (isoDate: string | undefined): Date | undefined => {
  if (!isoDate) return undefined;
  const next = new Date(isoDate).getTime() + DAY_MS;
  return next > Date.now() ? new Date(next) : undefined;
};

/** Reads the votes and the pending reward of the account; null on a token or while the resources are unknown. */
export function useTronVotes(
  host: TronCoinUIHost,
  { accountUUID, tokenId }: CoinUIAccountProps,
): TronVotes | null {
  const coinUIHost = useCoinUIHost();
  const format = coinUIHost.useFormatAmount();
  const discreet = coinUIHost.useDiscreetMode();
  const superRepresentatives = host.useSuperRepresentatives();
  const explorerUrlOf = coinUIHost.useAddressExplorerUrl(accountUUID);
  const resources = useSelector((state: RootState) =>
    selectAccountTronResources(state, accountUUID),
  );

  useAccountData("tron:resources", tokenId ? undefined : accountUUID);

  if (tokenId || !resources) return null;

  const { tronPower, votes, unwithdrawnReward, lastVotedDate, lastWithdrawnRewardDate } = resources;

  return {
    tronPower,
    votes: votes.map(({ address, voteCount, name }) => {
      const rank = superRepresentatives.find(sr => sr.address === address)?.rank;
      return {
        address,
        name: name ?? null,
        voteCount,
        isSR: rank !== undefined && rank < SR_THRESHOLD,
        explorerUrl: explorerUrlOf(address),
      };
    }),
    totalVotesUsed: votes.reduce((sum, { voteCount }) => sum + voteCount, 0),
    unwithdrawnReward: format(TRON_ASSET_ID, unwithdrawnReward, { discreet, showCode: true }),
    hasRewards: BigInt(unwithdrawnReward) > ZERO,
    durationDays: daysSince(lastVotedDate),
    nextRewardDate: claimAvailableDate(lastWithdrawnRewardDate),
  };
}
