import { decodeApduLogs } from "../../decode";
import { DEFAULT_DECODE_DEPS } from "../../defaults";
import {
  appAndVersionResponse,
  asDesktopExport,
  dmkLine,
  INTENT_QUEUE_TAG,
  sentApdu,
  type LogLine,
} from "../../fixtures/logBuilders";
import { apdu, hex, nodeSignerFactory, ok, patternBytes } from "../../fixtures/redaction";
import { prepareExplanation } from "../prepareExplanation";
import type { PrepareReady } from "./types";

type Json = Record<string, unknown>;

const GET_APP_AND_VERSION = "b001000000";
const STALE_ETHEREUM_KIT_LINE = dmkLine("[SignerEth] [SignTransactionDeviceAction]", "Signing");
const PARENT_HASH = [0xde, 0xad, 0xbe, 0xef, ...patternBytes(28, 7)];
const ISSUER = [0x02, ...patternBytes(32, 8)];
const BLOCK_HEADER = [
  0x01,
  0x01,
  0x01,
  0x02,
  0x20,
  ...PARENT_HASH,
  0x06,
  0x21,
  ...ISSUER,
  0x01,
  0x01,
  0x01,
];
const PARENT_HASH_PREFIX_DECIMAL = String(0xdeadbeef);
const BTC_TX = Array.from(patternBytes(45, 9));

const appOpened = (session: string, name: string, version: string): LogLine[] =>
  sentApdu(session, GET_APP_AND_VERSION, appAndVersionResponse(name, version));

async function explainLast(lines: readonly LogLine[]) {
  const decoded = decodeApduLogs(asDesktopExport(lines), DEFAULT_DECODE_DEPS);
  const result = await prepareExplanation(
    {
      groups: decoded.groups.slice(-1),
      registry: DEFAULT_DECODE_DEPS.registry,
      deviceModelId: "stax",
    },
    { createSigner: nodeSignerFactory },
  );
  expect(result.status).toBe("ready");
  const ready = result as PrepareReady;
  const { prompt } = ready.request;
  const selection = JSON.parse(
    prompt.slice(prompt.indexOf("\n") + 1, prompt.indexOf("\n</selection>")),
  ) as Json;
  return { decoded, ready, items: selection.items as Json[] };
}

describe("redaction of decoded logs with the generated registry", () => {
  it("should block a Ledger Sync session without lc or lengths", async () => {
    const { items, ready } = await explainLast([
      ...appOpened("s1", "Ledger Sync", "0.6.1"),
      ...sentApdu("s1", apdu(0xe0, 0x07, 0, 0, patternBytes(16, 3)), ok(patternBytes(16, 4))),
    ]);
    expect(items[0]).toMatchObject({
      kind: "blocked",
      exchange: {
        lc: null,
        coverage: "blocked",
        request: { payload: "[BLOCKED:LedgerSync]" },
        response: { length: null },
      },
    });
    expect(ready.notes.blocked).toEqual([{ reason: "LedgerSync", count: 1 }]);
  });

  it("should block Ledger Sync after a kit tag that a cancelled flow left behind", async () => {
    const { decoded, ready } = await explainLast([
      STALE_ETHEREUM_KIT_LINE,
      ...appOpened("s1", "Ledger Sync", "0.6.1"),
      ...sentApdu("s1", apdu(0xe0, 0x08, 0, 0, BLOCK_HEADER), ok()),
    ]);
    expect(decoded.exchanges[1]).toMatchObject({
      openApp: { name: "Ledger Sync", certainty: "observed" },
    });
    expect(decoded.exchanges[1].tableApp).not.toBe("Ethereum");
    const { copyText } = ready.request;
    expect(copyText).toContain("[BLOCKED:LedgerSync]");
    expect(copyText).not.toContain(PARENT_HASH_PREFIX_DECIMAL);
    expect(copyText.toLowerCase()).not.toContain(hex(PARENT_HASH.slice(0, 4)));
  });

  it("should block the Exchange app after a lingering kit tag", async () => {
    const { decoded, items } = await explainLast([
      STALE_ETHEREUM_KIT_LINE,
      ...appOpened("s1", "Exchange", "4.0.0"),
      ...sentApdu("s1", apdu(0xe0, 0x06, 0, 0, patternBytes(16, 5)), ok()),
    ]);
    expect(decoded.exchanges[1]).toMatchObject({ tableApp: "Exchange", appEvidence: "tracked" });
    expect(items[0]).toMatchObject({
      exchange: { lc: null, request: { payload: "[BLOCKED:ExchangeApp]" } },
    });
  });

  it("should block a Bitcoin transaction after a lingering kit tag", async () => {
    const { items } = await explainLast([
      STALE_ETHEREUM_KIT_LINE,
      ...appOpened("s1", "Bitcoin", "2.4.1"),
      ...sentApdu("s1", apdu(0xe0, 0x44, 0, 0, BTC_TX), ok()),
    ]);
    expect(items[0]).toMatchObject({
      exchange: { lc: null, request: { payload: "[BLOCKED:BitcoinTx]" } },
    });
  });

  it("should block the Exchange app opened after a cancelled kit intent", async () => {
    const { decoded, items } = await explainLast([
      dmkLine("[SignerSolana] [SignTransactionDeviceAction]", "Signing"),
      ...appOpened("s1", "Solana", "1.4.0"),
      dmkLine(INTENT_QUEUE_TAG, "Cancelling intent"),
      ...appOpened("s2", "Exchange", "4.0.0"),
      ...sentApdu("s2", apdu(0xe0, 0x03, 0, 0), "0102030405060708090a9000"),
    ]);
    expect(decoded.exchanges[2]).toMatchObject({ tableApp: "Exchange", appEvidence: "tracked" });
    expect(items[0]).toMatchObject({
      exchange: { request: { payload: "[BLOCKED:ExchangeApp]" }, response: { length: null } },
    });
  });

  it("should send a chunked blocked command as one item that hides its chunk count", async () => {
    const chunk = (index: number) =>
      sentApdu("s1", apdu(0xe0, 0x44, index === 0 ? 0x00 : 0x80, 0x00, BTC_TX), ok());
    const { decoded, items, ready } = await explainLast([
      ...appOpened("s1", "Bitcoin", "2.4.1"),
      ...Array.from({ length: 9 }, (_, index) => chunk(index)).flat(),
    ]);
    expect(decoded.groups.at(-1)?.kind).toBe("chunks");
    expect(items).toEqual([expect.objectContaining({ ref: "G1", kind: "blocked" })]);
    const selection = JSON.stringify(items);
    expect(selection).not.toContain('"count"');
    expect(selection).not.toContain('"total"');
    expect(selection).not.toContain('"80"');
    expect(ready.request.prompt).toContain("1 exchanges in 1 items");
  });
});
