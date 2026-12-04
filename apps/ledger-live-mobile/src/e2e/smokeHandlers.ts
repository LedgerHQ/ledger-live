import type { RequestHandler } from "msw";
import dadaHandlers from "~/mocks/dada/handler";
import statusHandlers from "~/mocks/status/handler";
import cmcHandlers from "~/mocks/cmc/handler";
import a4Handlers, { A4_BASE_URLS } from "./smokeMocks/a4";
import btcExplorerHandlers from "./smokeMocks/btc";
import ethExplorerHandlers from "./smokeMocks/eth";

/** The app's own dev mocks that serve static reference data. The card handlers match wildcard urls, so they stay out. */
const smokeHandlers: RequestHandler[] = [
  ...dadaHandlers,
  ...statusHandlers,
  ...cmcHandlers,
  ...btcExplorerHandlers,
  ...ethExplorerHandlers,
  ...a4Handlers,
];

/** Endpoints that axios reaches through XMLHttpRequest, which cannot carry a mocked answer in the app. */
export const fetchRoutedPrefixes = [
  "https://explorers.api.live.ledger.com/blockchain/v4/btc/",
  "https://explorers.api.live.ledger.com/blockchain/v4/eth/",
  ...A4_BASE_URLS.map(baseUrl => `${baseUrl}/`),
];

export default smokeHandlers;
