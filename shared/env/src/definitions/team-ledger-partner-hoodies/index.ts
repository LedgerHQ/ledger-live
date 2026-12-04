import { boolParser, stringParser } from "@ledgerhq/live-env";

const teamLedgerPartnerHoodies = {
  API_TEZOS_BLOCKCHAIN_EXPLORER_API_ENDPOINT: {
    def: "https://xtz-explorer.api.live.ledger.com/explorer",
    parser: stringParser,
    desc: "Ledger explorer API for tezos",
  },
  CANTON_API_KEY: {
    def: "",
    parser: stringParser,
    desc: "API key for Canton network gateway authentication",
  },
  CANTON_NODE_ID_OVERRIDE: {
    def: "",
    parser: stringParser,
    desc: "(dev feature) Switch Canton gateway nodeId for testing different presets.",
  },
  LEGACY_KT_SUPPORT_TO_YOUR_OWN_RISK: {
    def: false,
    parser: boolParser,
    desc: "enable sending to KT accounts. Not tested.",
  },
};

export default teamLedgerPartnerHoodies;
