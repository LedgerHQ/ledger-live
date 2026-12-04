import type { RequestHandler } from "msw";
import dadaHandlers from "~/mocks/dada/handler";
import statusHandlers from "~/mocks/status/handler";
import cmcHandlers from "~/mocks/cmc/handler";
import btcExplorerHandlers from "./smokeMocks/btc";

/** The app's own dev mocks that serve static reference data. The card handlers match wildcard urls, so they stay out. */
const smokeHandlers: RequestHandler[] = [
  ...dadaHandlers,
  ...statusHandlers,
  ...cmcHandlers,
  ...btcExplorerHandlers,
];

/** Endpoints that axios reaches through XMLHttpRequest, which cannot carry a mocked answer in the app. */
export const fetchRoutedPrefixes = ["https://explorers.api.live.ledger.com/blockchain/v4/btc/"];

export default smokeHandlers;
