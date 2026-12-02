import type { ExchangeGroup } from "../types";
import { prepareExplanation, requestContainsKey, selectionOf } from "./prepareExplanation";
import { buildCopyText } from "./prompt/copyText";
import { MAX_PROMPT_CHARS } from "./prompt/limits";
import {
  FIXTURE_REGISTRY,
  H,
  TAG,
  apdu,
  constantSign,
  deterministicSign,
  exchange,
  group,
  nodeSignerFactory,
  ok,
  pathBytes,
  patternBytes,
  single,
} from "../fixtures/redaction";
import { projectSelection } from "./redaction/project";
import type { PrepareDeps, PrepareReady, PrepareResult, Projector } from "./redaction/types";

const ETH_PATH = pathBytes([H(44), H(60), H(7), 0, 123]);
const TRACKED_ETH = { tableApp: "Ethereum", appEvidence: "tracked", layer: "app" } as const;
const GET_ADDRESS = single({
  ...TRACKED_ETH,
  request: apdu(0xe0, 0x02, 0, 0, ETH_PATH),
  response: ok(),
});
const SIGN_DEPS: PrepareDeps = { createSigner: async () => deterministicSign() };

const prepare = (
  groups: readonly ExchangeGroup[],
  deps: PrepareDeps = SIGN_DEPS,
  apiKey?: string | null,
) =>
  prepareExplanation({ groups, registry: FIXTURE_REGISTRY, deviceModelId: "stax", apiKey }, deps);

const readyOf = (result: PrepareResult): PrepareReady => {
  if (result.status !== "ready") throw new Error(`blocked: ${result.reason}`);
  return result;
};

const tagsOf = (text: string): Set<string> => new Set(text.match(new RegExp(`#${TAG}`, "g")) ?? []);

describe("prepareExplanation blocked states", () => {
  it("should block an empty selection", async () => {
    await expect(prepare([])).resolves.toEqual({ status: "blocked", reason: "empty", hits: [] });
    await expect(prepare([group("single", [])])).resolves.toMatchObject({ reason: "empty" });
  });

  it("should block when the page has no crypto.subtle", async () => {
    await expect(prepare([GET_ADDRESS], {})).resolves.toMatchObject({
      status: "blocked",
      reason: "unsupported",
    });
    await expect(
      prepareExplanation({ groups: [GET_ADDRESS], registry: FIXTURE_REGISTRY }),
    ).resolves.toMatchObject({
      reason: "unsupported",
    });
  });

  it("should block on any internal error", async () => {
    const failingProjector: Projector = () => {
      throw new Error("boom");
    };
    await expect(
      prepare([GET_ADDRESS], { ...SIGN_DEPS, projector: failingProjector }),
    ).resolves.toEqual({
      status: "blocked",
      reason: "internal",
      hits: [],
    });
    await expect(
      prepare([GET_ADDRESS], {
        createSigner: async () => {
          throw new Error("no key");
        },
      }),
    ).resolves.toMatchObject({ reason: "internal" });
  });

  it("should block when two values collide on one tag", async () => {
    const twoAddresses = [
      GET_ADDRESS,
      single({
        ...TRACKED_ETH,
        request: apdu(0xe0, 0x02, 0, 0, pathBytes([H(44), H(60), H(8), 0, 1])),
      }),
    ];
    await expect(
      prepare(twoAddresses, { createSigner: async () => constantSign }),
    ).resolves.toMatchObject({
      reason: "internal",
    });
  });

  it("should block on a leak-scan hit and keep only the rule names", async () => {
    const leakyProjector: Projector = input => {
      const projection = projectSelection(input);
      const root = projection.root;
      if (root.t !== "obj") throw new Error("unexpected root");
      return {
        ...projection,
        root: {
          t: "obj",
          entries: [...root.entries, ["leak", { t: "lit", v: "alice@example.com" }]],
        },
      };
    };
    const result = await prepare([GET_ADDRESS], { ...SIGN_DEPS, projector: leakyProjector });
    expect(result).toEqual({
      status: "blocked",
      reason: "leak-scan",
      hits: [{ rule: "R8", where: "copyText", excerpt: "alic...(17)" }],
    });
    expect(Object.isFrozen(result)).toBe(true);
  });

  it("should block when the API key appears in the text", async () => {
    const result = await prepare([GET_ADDRESS], SIGN_DEPS, "Explain the selected exchanges");
    expect(result).toMatchObject({
      status: "blocked",
      reason: "leak-scan",
      hits: [{ rule: "R16", excerpt: "(api key)" }],
    });
  });

  it("should block a selection that is too large", async () => {
    const chunkGroup = () =>
      group(
        "chunks",
        Array.from({ length: 5 }, (_, index) =>
          exchange({
            ...TRACKED_ETH,
            request: apdu(0xe0, 0x04, 0x80, 0, patternBytes(200, index)),
            response: ok(),
            name: "signTransaction",
            nameSource: "registry",
            candidates: ["signTransaction", "Ethereum: signTransaction"],
            chunk: { index: index + 1, total: 5 },
            time: index,
            sessionId: "session",
          }),
        ),
      );
    const result = await prepare(Array.from({ length: 60 }, chunkGroup));
    expect(result).toEqual({ status: "blocked", reason: "too-large", hits: [] });
  });
});

describe("prepareExplanation ready state", () => {
  it("should freeze the prepared request and expose exactly what will be sent", async () => {
    const result = readyOf(
      await prepare([GET_ADDRESS, single({ layer: "os", request: apdu(0xe0, 0x01, 0, 0) })]),
    );
    const { request } = result;
    expect(Object.isFrozen(result)).toBe(true);
    expect(Object.isFrozen(request)).toBe(true);
    expect(Object.isFrozen(request.system)).toBe(true);
    expect(request.system).toHaveLength(2);
    expect(request.system[1]).toMatch(/^<reference_apps>\nApp Ethereum\n/);
    expect(request.prompt).toMatch(/^<selection>\n\{\n "device": "stax",/);
    expect(request.prompt).toMatch(/Explain the selected exchanges: 2 exchanges in 2 items\.$/);
    expect(request.copyText).toBe(buildCopyText(request.system, request.prompt));
    expect(request).toMatchObject({ exchanges: 2, items: 2, omittedItems: 0 });
    expect(request.chars).toBe(request.system.join("").length + request.prompt.length);
    expect(result.notes).toEqual({ lengthsOnly: 0, blocked: [], truncated: null });
  });

  it("should send one system part when no app is tracked", async () => {
    const result = readyOf(
      await prepare([single({ layer: "os", request: apdu(0xe0, 0x01, 0, 0) })]),
    );
    expect(result.request.system).toHaveLength(1);
  });

  it("should report lengths-only, blocked and truncated notes", async () => {
    const groups = [
      single({ appEvidence: "inferred", request: apdu(0xe0, 0x02, 0, 0, ETH_PATH) }),
      single({ layer: "os", request: apdu(0xe0, 0xd2, 0, 0, [0x41]) }),
      ...Array.from({ length: 40 }, () => GET_ADDRESS),
    ];
    const result = readyOf(await prepare(groups));
    expect(result.notes).toEqual({
      lengthsOnly: 1,
      blocked: [{ reason: "DeviceName", count: 1 }],
      truncated: { omittedItems: 2, omittedExchanges: 2 },
    });
    expect(result.request.omittedItems).toBe(2);
    expect(result.request.prompt).toContain(
      "2 items (2 exchanges) between G30 and G33 were left out",
    );
  });

  it("should keep a local map from placeholders to real values", async () => {
    const result = readyOf(await prepare([GET_ADDRESS]));
    const [placeholder] = result.request.prompt.match(
      new RegExp(`\\[Acct#${TAG}\\]`),
    ) as RegExpMatchArray;
    expect(result.rehydration.get(placeholder)).toBe("7");
  });

  it("should never put a number array in the selection", async () => {
    const result = readyOf(await prepare([GET_ADDRESS]));
    expect(result.request.prompt).not.toMatch(/\[\s*\d/);
  });

  it("should share no tag between two preparations of the same selection", async () => {
    const first = readyOf(await prepare([GET_ADDRESS], { createSigner: nodeSignerFactory }));
    const second = readyOf(await prepare([GET_ADDRESS], { createSigner: nodeSignerFactory }));
    const firstTags = tagsOf(first.request.prompt);
    expect(firstTags.size).toBeGreaterThan(0);
    [...tagsOf(second.request.prompt)].forEach(tag => expect(firstTags.has(tag)).toBe(false));
  });

  it("should stay under the character limit it enforces", async () => {
    const result = readyOf(await prepare([GET_ADDRESS]));
    expect(
      (result.request.system[1] ?? "").length + result.request.prompt.length,
    ).toBeLessThanOrEqual(MAX_PROMPT_CHARS);
  });
});

describe("requestContainsKey", () => {
  it("should find a key in the copy text only when one is given", async () => {
    const { request } = readyOf(await prepare([GET_ADDRESS]));
    expect(requestContainsKey(request, "Explain the selected")).toBe(true);
    expect(requestContainsKey(request, "sk-ant-api03-absent")).toBe(false);
    expect(requestContainsKey(request, "")).toBe(false);
    expect(requestContainsKey(request, null)).toBe(false);
    expect(requestContainsKey(request, undefined)).toBe(false);
  });
});

describe("rescan", () => {
  it("should pass the prepared parts again", async () => {
    const result = readyOf(await prepare([GET_ADDRESS]));
    const { system, prompt } = result.request;
    expect(result.rescan({ system, prompt }, null)).toEqual({ ok: true });
  });

  it("should flag a value added to the user turn", async () => {
    const result = readyOf(await prepare([GET_ADDRESS]));
    const { system, prompt } = result.request;
    const scan = result.rescan({ system, prompt: `${prompt}\ne004800002ddeeff0011` }, null);
    expect(scan).toMatchObject({ ok: false, hits: [expect.objectContaining({ rule: "R1" })] });
  });

  it("should flag markup added inside the selection", async () => {
    const result = readyOf(await prepare([GET_ADDRESS]));
    const { system, prompt } = result.request;
    const scan = result.rescan({ system, prompt: prompt.replace('"device"', '<b>"device"') }, null);
    expect(scan).toMatchObject({ ok: false, hits: [expect.objectContaining({ rule: "R21" })] });
  });

  it("should flag the API key typed in a system part", async () => {
    const result = readyOf(await prepare([GET_ADDRESS]));
    const key = "custom-key-value";
    const scan = result.rescan(
      { system: [`${result.request.system[0]} ${key}`], prompt: result.request.prompt },
      key,
    );
    expect(scan).toMatchObject({ ok: false, hits: [expect.objectContaining({ rule: "R16" })] });
  });
});

describe("selectionOf", () => {
  it("should return the text between the selection tags", () => {
    expect(selectionOf("<selection>\n{}\n</selection>\nExplain.")).toBe("{}");
  });

  it("should return the whole prompt when the tags are gone", () => {
    expect(selectionOf("Explain.")).toBe("Explain.");
  });
});
