import MarketHandlers from "./market";
import MarketAssetNewsHandlers from "./marketAssetNews";
import CryptoIconsHandlers from "./cryptoIcons";
import CounterValuesHandlers from "./countervalues";
import CurrencyFiatHandlers from "./currencyFiat";
import AssetsHandlers from "./assets";
import FearAndGreedHandlers from "./fearAndGreed";
import AltcoinSeasonHandlers from "./altcoinSeason";
import ConcordiumHandlers from "./concordium";
import BuyHandlers from "./buy";
import SwapHandlers from "./swap";
import LedgerSyncHandlers from "./ledgerSync";
import { avatarManifestHandlers } from "@features/platform-avatar/mock";

export default [
  ...MarketHandlers,
  ...MarketAssetNewsHandlers,
  ...ConcordiumHandlers,
  ...CryptoIconsHandlers,
  ...CounterValuesHandlers,
  ...CurrencyFiatHandlers,
  ...AssetsHandlers,
  ...FearAndGreedHandlers,
  ...AltcoinSeasonHandlers,
  ...BuyHandlers,
  ...SwapHandlers,
  ...LedgerSyncHandlers,
  ...avatarManifestHandlers,
];
