import { http, HttpResponse } from "msw";

const EXPLORER = "https://explorers.api.live.ledger.com/blockchain/v4/btc";

const FUNDED_ADDRESS = "bc1qtcpu0eacr3jpfesjgt8qqup85mr6l6drfd70ay";
const SENDER_ADDRESS = "bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq";
const FUNDED_SCRIPT_HEX = "00145e03c7e7b81c6414e61242ce007027a6c7afe9a3";

const CURRENT_BLOCK = {
  height: 978140,
  hash: "00000000000000000001a3b5c7d9e1f30415263748596a7b8c9dae0f1223344f",
  time: "2026-12-01T10:00:00Z",
};

const block = (height: number) => ({
  height,
  hash: height.toString(16).padStart(64, "0"),
  time: "2026-06-01T10:00:00Z",
});

type Funding = { id: string; hex: string; sats: number; height: number };

// Each hex deserialises to a transaction whose double-SHA256 is its id, which the device checks
const FUNDING: Funding[] = [
  {
    id: "2c01646bbef4b2c4de20675cf5e34479b6f99fc5e4e2633bda87c91c8344cf79",
    hex: "020000000101010101010101010101010101010101010101010101010101010101010101010000000000fdffffff0160ea0000000000001600145e03c7e7b81c6414e61242ce007027a6c7afe9a300000000",
    sats: 60000,
    height: 900001,
  },
  {
    id: "69c478c8cd63c58fb39935b180a58b44c899df6c5a89809e485c4421f0836a28",
    hex: "020000000102020202020202020202020202020202020202020202020202020202020202020000000000fdffffff01409c0000000000001600145e03c7e7b81c6414e61242ce007027a6c7afe9a300000000",
    sats: 40000,
    height: 900002,
  },
];

const explorerTx = ({ id, sats, height }: Funding) => ({
  id,
  hash: id,
  block: block(height),
  received_at: "2026-06-01T10:00:00Z",
  confirmations: CURRENT_BLOCK.height - height + 1,
  lock_time: 0,
  fees: "1000",
  inputs: [
    {
      input_index: 0,
      output_hash: "0".repeat(64),
      output_index: 0,
      value: String(sats + 1000),
      address: SENDER_ADDRESS,
      sequence: 4294967293,
    },
  ],
  outputs: [
    {
      output_index: 0,
      value: String(sats),
      address: FUNDED_ADDRESS,
      script_hex: FUNDED_SCRIPT_HEX,
    },
  ],
});

const numberParam = (url: URL, name: string): number | undefined => {
  const value = url.searchParams.get(name);
  return value === null ? undefined : Number(value);
};

const handlers = [
  http.get(`${EXPLORER}/address/:address/txs`, ({ params, request }) => {
    if (params.address !== FUNDED_ADDRESS) return HttpResponse.json({ data: [], token: null });
    const url = new URL(request.url);
    const from = numberParam(url, "from_height") ?? 0;
    const to = numberParam(url, "to_height") ?? Number.POSITIVE_INFINITY;
    const data = FUNDING.filter(tx => tx.height >= from && tx.height <= to).map(explorerTx);
    return HttpResponse.json({ data, token: null });
  }),
  http.get(`${EXPLORER}/address/:address/txs/pending`, () => HttpResponse.json([])),
  // A txid this file does not know belongs to the account the app restored from its userdata, whose
  // real hex the device needs to sign, so it reaches the real explorer.
  http.get(`${EXPLORER}/tx/:txid/hex`, ({ params }) => {
    const funding = FUNDING.find(tx => tx.id === params.txid);
    return funding ? HttpResponse.json({ hex: funding.hex }) : undefined;
  }),
  http.get(`${EXPLORER}/tx/:txid`, ({ params }) => {
    const funding = FUNDING.find(tx => tx.id === params.txid);
    if (!funding) return undefined;
    return HttpResponse.json({
      ...explorerTx(funding),
      outputs: explorerTx(funding).outputs.map(output => ({ ...output, spent_at_height: null })),
    });
  }),
  http.get(`${EXPLORER}/block/current`, () => HttpResponse.json(CURRENT_BLOCK)),
  http.get(`${EXPLORER}/block/:height`, ({ params }) =>
    HttpResponse.json([block(Number(params.height))]),
  ),
  http.get(`${EXPLORER}/fees`, () =>
    HttpResponse.json({ "2": 3000, "3": 2000, "6": 1000, last_updated: 1764583200 }),
  ),
  http.get(`${EXPLORER}/network`, () =>
    HttpResponse.json({
      relay_fee: "0.00001000",
      incremental_fee: "0.00001000",
      version: "290000",
      subversion: "/Satoshi:29.0.0/",
    }),
  ),
];

export default handlers;
