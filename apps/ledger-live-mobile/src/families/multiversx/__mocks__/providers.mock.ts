export const PROVIDERS_URL = "https://delegations-elrond.coin.ledger.com/providers";
export const DELEGATION_CONTRACT = "erd1qqqqqqqqqqqqqqqpqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqzllls8a5w6u";
export const PROVIDER_NAME = "Ledger by Figment";

export const PROVIDERS = [
  {
    contract: DELEGATION_CONTRACT,
    identity: { name: PROVIDER_NAME },
    maxDelegationCap: "0",
    totalActiveStake: "0",
    withDelegationCap: false,
  },
];
