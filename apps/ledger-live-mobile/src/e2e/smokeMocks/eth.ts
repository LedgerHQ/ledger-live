import { http, HttpResponse } from "msw";

const EXPLORER = "https://explorers.api.live.ledger.com/blockchain/v4/eth";

// The account the USDT send debits: it needs ether for gas and a USDT balance
const FUNDED_ADDRESS = "0x30Fb429E206729962c548b9a8d7E79095cC7E0E2";
const SENDER_ADDRESS = "0x1111111111111111111111111111111111111111";
const USDT_CONTRACT = "0xdAC17F958D2ee523a2206206994597C13D831ec7";
const TRANSFER_SELECTOR = "0xa9059cbb";

const CURRENT_BLOCK = {
  hash: "0x00000000000000000000000000000000000000000000000000000000017d7840",
  height: 25000000,
  time: "2026-12-01T10:00:00Z",
  prevHash: "0x00000000000000000000000000000000000000000000000000000000017d783f",
  txs: [] as string[],
};

const block = (height: number) => ({
  ...CURRENT_BLOCK,
  height,
  hash: `0x${height.toString(16).padStart(64, "0")}`,
  prevHash: `0x${(height - 1).toString(16).padStart(64, "0")}`,
});

type Transfer = { contract: string; from: string; to: string; count: string };

type Tx = {
  hash: string;
  height: number;
  from: string;
  to: string;
  value: string;
  input: string | null;
  transfers: Transfer[];
};

const FUNDED_TXS: Tx[] = [
  {
    hash: "0x0000000000000000000000000000000000000000000000000000000000000a01",
    height: 21000000,
    from: SENDER_ADDRESS,
    to: FUNDED_ADDRESS,
    value: "1000000000000000000",
    input: null,
    transfers: [],
  },
  {
    hash: "0x0000000000000000000000000000000000000000000000000000000000000a02",
    height: 21000100,
    from: SENDER_ADDRESS,
    to: USDT_CONTRACT,
    value: "0",
    input: TRANSFER_SELECTOR,
    transfers: [
      { contract: USDT_CONTRACT, from: SENDER_ADDRESS, to: FUNDED_ADDRESS, count: "100000000" },
    ],
  },
];

type Account = { balance: string; nonce: number; usdt: string; txs: Tx[] };

const EMPTY_ACCOUNT: Account = { balance: "0", nonce: 0, usdt: "0", txs: [] };

const ACCOUNTS = new Map<string, Account>([
  [
    FUNDED_ADDRESS.toLowerCase(),
    { balance: "1000000000000000000", nonce: 7, usdt: "100000000", txs: FUNDED_TXS },
  ],
]);

const accountOf = (address: string): Account =>
  ACCOUNTS.get(address.toLowerCase()) ?? EMPTY_ACCOUNT;

const explorerTx = ({ hash, height, from, to, value, input, transfers }: Tx) => ({
  hash,
  transaction_type: 2,
  nonce: "0x0",
  nonce_value: 0,
  value,
  gas: "21000",
  gas_price: "20000000000",
  max_fee_per_gas: "30000000000",
  max_priority_fee_per_gas: "1000000000",
  from,
  to,
  transfer_events: transfers,
  erc721_transfer_events: [],
  erc1155_transfer_events: [],
  approval_events: [],
  actions: [],
  confirmations: CURRENT_BLOCK.height - height + 1,
  input,
  gas_used: "21000",
  cumulative_gas_used: "21000",
  status: 1,
  received_at: "2026-01-01T10:00:00Z",
  block: block(height),
});

const numberParam = (url: URL, name: string): number | undefined => {
  const value = url.searchParams.get(name);
  return value === null ? undefined : Number(value);
};

type Erc20Query = { address: string; contract: string };
type GasQuery = { data?: string };

const handlers = [
  http.get(`${EXPLORER}/address/:address/txs`, ({ params, request }) => {
    const url = new URL(request.url);
    const from = numberParam(url, "from_height") ?? 0;
    const to = numberParam(url, "to_height") ?? Number.POSITIVE_INFINITY;
    const txs = accountOf(String(params.address)).txs.filter(
      tx => tx.height >= from && tx.height <= to,
    );
    return HttpResponse.json({ data: txs.map(explorerTx), token: "" });
  }),
  http.get(`${EXPLORER}/address/:address/balance`, ({ params }) =>
    HttpResponse.json({
      address: params.address,
      balance: accountOf(String(params.address)).balance,
    }),
  ),
  http.get(`${EXPLORER}/address/:address/nonce`, ({ params }) =>
    HttpResponse.json({ address: params.address, nonce: accountOf(String(params.address)).nonce }),
  ),
  http.post(`${EXPLORER}/erc20/balances`, async ({ request }) => {
    const queries = (await request.json()) as Erc20Query[];
    return HttpResponse.json(
      queries.map(({ address, contract }) => ({
        address,
        contract,
        balance:
          contract.toLowerCase() === USDT_CONTRACT.toLowerCase() ? accountOf(address).usdt : "0",
      })),
    );
  }),
  http.post(`${EXPLORER}/tx/estimate-gas-limit`, async ({ request }) => {
    const { data } = (await request.json()) as GasQuery;
    return HttpResponse.json({ estimated_gas_limit: data && data !== "0x" ? "65000" : "21000" });
  }),
  http.get(`${EXPLORER}/gastracker/barometer`, () =>
    HttpResponse.json({
      low: "10000000000",
      medium: "20000000000",
      high: "30000000000",
      next_base: "15000000000",
    }),
  ),
  http.get(`${EXPLORER}/block/current`, () => HttpResponse.json(CURRENT_BLOCK)),
  http.get(`${EXPLORER}/block/:height`, ({ params }) =>
    HttpResponse.json([block(Number(params.height))]),
  ),
];

export default handlers;
