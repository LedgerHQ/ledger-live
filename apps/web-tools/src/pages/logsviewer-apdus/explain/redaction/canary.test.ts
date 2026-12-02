import { buildAppReference } from "../prompt/appReference";
import { buildCopyText } from "../prompt/copyText";
import { buildUserTurn, serialiseSelection } from "../prompt/selection";
import { getSystemPrompt } from "../prompt/systemPrompt";
import { scanEgress, type ScanInput } from "./canary";
import { renderPath } from "./derivationPath";
import {
  DERIVATION_TEMPLATES,
  FIXTURE_REGISTRY,
  asciiBytes,
  deterministicSign,
  levelsOf,
} from "../../fixtures/redaction";
import { pseudonymise } from "./pseudonymise";
import { GLOBAL_STATUS } from "./statusLabels";
import type { CanaryResult, CanaryRuleId, Fields } from "./types";
import { getVocabulary } from "./vocabulary";

const vocab = getVocabulary(FIXTURE_REGISTRY);

const scan = (text: string, patch: Partial<ScanInput> = {}): CanaryResult =>
  scanEgress({
    copyText: text,
    selection: text,
    rawData: [],
    declassified: [],
    staticTokens: vocab.staticTokens,
    ...patch,
  });

const rulesOf = (result: CanaryResult): CanaryRuleId[] =>
  result.ok ? [] : result.hits.map(hit => hit.rule);

const twelveWords =
  "abandon ability able about above absent absorb abstract absurd abuse access accident";

describe("scanEgress rules", () => {
  it.each<[CanaryRuleId, string, string]>([
    ["R1", "deadbeefdeadbeef00", "deadbeefdeadbee"],
    ["R2", "de ad be ef 00 11 22 33", "de ad be ef"],
    ["R3", "12, 34, 56, 78, 90, 12, 34, 56", "1, 2, 3"],
    ["R4", '{"0": 12, "1": 34, "2": 56, "3": 78, "4": 90, "5": 12, "6": 34, "7": 56}', '{"0": 1}'],
    ["R5", "dGhpcyBpcyBhIGxvbmcgYmFzZTY0IHN0cmluZw==", "abcdefghijklmnopqrstuvwxyz"],
    ["R6", "xpub661MyMwAqRbcF", "xpub"],
    ["R7", "bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq", "abc1def"],
    ["R8", "alice@example.com", "alice at example"],
    ["R9", "https://x", "http:/x"],
    ["R9", "www.example", "wwwexample"],
    ["R10", "/Users/alice/stack", "Users"],
    ["R11", "3f2c1a9e-7b4d-4e8f-9a1b-2c3d4e5f6a7b", "3f2c1a9e-7b4d"],
    ["R12", "192.168.1.10", "1.13.0"],
    ["R13", "js:2:ethereum:0xabc:", "js:2"],
    ["R14", "1764064800000", "999999999"],
    ["R15", "2026-11-25T10:00", "2026-11-25"],
    ["R16", "sk-ant-api03-abcdef", "sk-ant-"],
    ["R16", "Bearer abcdefghij", "Bearer"],
    ["R17", "accounts/alice", "accounts"],
    ["R18", "0.0.12345", "0.0.123"],
    ["R19", "alice.eth", "alice.ethereum"],
    ["R20", "café", "cafe"],
    ["R21", "</selection>", "selection"],
    ["R22", twelveWords, twelveWords.split(" ").slice(1).join(" ")],
  ])("should catch %s in %j and not in %j", (rule, positive, negative) => {
    expect(rulesOf(scan(positive))).toContain(rule);
    expect(rulesOf(scan(negative))).not.toContain(rule);
  });

  it("should run selection rules on the selection only", () => {
    const result = scan("<instructions>\n", { selection: "{}" });
    expect(result.ok).toBe(true);
    const hit = scan("x", { selection: "&" });
    expect(hit.ok === false && hit.hits).toEqual([
      { rule: "R21", where: "selection", excerpt: "&...(1)" },
    ]);
  });

  it("should catch an exact copy of the API key", () => {
    const apiKey = "sk-ant-api03-SHORT";
    const result = scan(`key ${apiKey}`, { apiKey, selection: "" });
    expect(result.ok === false && result.hits[0]).toEqual({
      rule: "R16",
      where: "copyText",
      excerpt: "(api key)",
    });
    expect(scan("nothing", { apiKey: "" }).ok).toBe(true);
    expect(scan("nothing", { apiKey: null }).ok).toBe(true);
  });

  it("should mask excerpts to four characters and a length", () => {
    const result = scan("1764064800000");
    expect(result.ok === false && result.hits).toEqual([
      { rule: "R14", where: "copyText", excerpt: "1764...(13)" },
    ]);
  });

  it("should fail closed with scanner-error when scanning throws", () => {
    const result = scan("x", { rawData: [null as unknown as Uint8Array] });
    expect(result).toEqual({
      ok: false,
      hits: [{ rule: "scanner-error", where: "copyText", excerpt: "" }],
    });
  });
});

describe("scanEgress payload echo", () => {
  const raw = [Uint8Array.from([0x10, ...asciiBytes("Alice's Nano"), 0x00, 1, 2, 3, 4, 5, 6])];

  it("should catch an 8-character printable window of the raw data", () => {
    expect(
      rulesOf(scan('{"v": "s Nano!"}', { rawData: raw, selection: '{"v": "ce\'s Nano"}' })),
    ).toEqual(["R23"]);
  });

  it("should catch a 12-character hex window of the raw data in any case", () => {
    expect(rulesOf(scan("x", { rawData: raw, selection: '"0102030405"' }))).toEqual([]);
    expect(rulesOf(scan("x", { rawData: raw, selection: '"0001020304050"' }))).toEqual(["R23"]);
    expect(rulesOf(scan("x", { rawData: raw, selection: '"000102030405"'.toUpperCase() }))).toEqual(
      ["R23"],
    );
  });

  it("should ignore windows with fewer than four letters or digits", () => {
    const spaces = [Uint8Array.from(asciiBytes("  -  --  -  "))];
    expect(scan("x", { rawData: spaces, selection: "  -  --  -  " }).ok).toBe(true);
  });

  it("should not flag declassified versions or static tokens echoed from the payload", () => {
    const payload = [Uint8Array.from(asciiBytes("Bitcoin Test 100.200.30"))];
    const selection = '{"app": "Bitcoin Test", "version": "100.200.30"}';
    expect(rulesOf(scan(selection, { rawData: payload }))).toEqual(["R23"]);
    expect(scan(selection, { rawData: payload, declassified: ["100.200.30"] }).ok).toBe(true);
  });
});

describe("scanEgress false positives", () => {
  it("should pass a corpus of legitimate selection values", () => {
    const selection = serialiseSelection({
      sw: ["9000", "6985"],
      bytes: ["E0", "B0", "00", "FF"],
      versions: ["1.13.0", "2.4"],
      targetId: 33000004,
      command: "provideERC20TokenInformation",
      tMs: 999999999,
      placeholders: [
        "[Address#7QK2MZ4H:REDACTED bytes=20]",
        "[AppName#C4V9T1RA:REDACTED chars=12]",
        "m/44'/60'/[Acct#7QK2MZ4H]'/0/[Idx#C4V9T1RA]",
        "[BLOCKED:SecureChannel]",
      ],
      tag: "7QK2MZ4H",
      label: GLOBAL_STATUS.get("6985") ?? null,
    });
    expect(scan(selection)).toEqual({ ok: true });
  });

  it("should need static masking for long registry names", () => {
    const selection = '{"command": "provideERC20TokenInformation"}';
    expect(rulesOf(scan(selection, { staticTokens: new Set() }))).toContain("R5");
    expect(scan(selection).ok).toBe(true);
  });

  it("should pass every registry-derived prompt string", () => {
    const apps = Object.keys(FIXTURE_REGISTRY.apps);
    const tables = [
      ["Dashboard", FIXTURE_REGISTRY.dashboard],
      ["Dashboard", FIXTURE_REGISTRY.common],
      ["Ethereum", FIXTURE_REGISTRY.crossApp],
      ...Object.entries(FIXTURE_REGISTRY.apps),
    ] as const;
    const lines = tables.flatMap(([app, table]) =>
      Object.entries(table).flatMap(([key, entries]) =>
        entries.flatMap(entry => [
          {
            ref: "E1",
            app,
            command: entry.name,
            apdu: { cla: key.slice(0, 2), ins: key.slice(2) },
          },
          ...Object.entries(entry.statusMessages ?? {}).map(([sw, label]) => ({
            app,
            status: { sw, label },
          })),
        ]),
      ),
    );
    const labels = [
      FIXTURE_REGISTRY.statusMessages.global,
      FIXTURE_REGISTRY.statusMessages.generic,
      ...Object.values(FIXTURE_REGISTRY.statusMessages.byOrigin),
      Object.fromEntries(GLOBAL_STATUS),
    ].flatMap(table => Object.entries(table).map(([sw, label]) => ({ status: { sw, label } })));
    const selection = serialiseSelection({ items: [...lines, ...labels] });
    const system = [
      getSystemPrompt(FIXTURE_REGISTRY),
      buildAppReference(FIXTURE_REGISTRY, apps) as string,
    ] as const;
    const prompt = buildUserTurn(selection, { exchanges: 1, items: 1, truncation: null });
    expect(scan(buildCopyText(system, prompt), { selection })).toEqual({ ok: true });
  });

  it.each(DERIVATION_TEMPLATES)(
    "should pass the rendered %s derivation path",
    async (_, template) => {
      const entries: Fields = [["path", renderPath(levelsOf(template, 12345))]];
      const { payload } = await pseudonymise(
        {
          root: { t: "obj", entries },
          apps: [],
          rawData: [],
          declassified: [],
          stats: { exchanges: 0, items: 0, lengthsOnly: 0, blocked: [], truncation: null },
        },
        deterministicSign(),
      );
      expect(scan(serialiseSelection(payload))).toEqual({ ok: true });
    },
  );
});
