import { buildCopyText } from "./prompt/copyText";
import {
  NO_EDITS,
  applyEdits,
  checkEdits,
  editPart,
  isEdited,
  type PromptEdits,
} from "./promptEdits";
import type { PrepareReady, PreparedRequest, SystemParts } from "./redaction/types";

function requestOf(system: SystemParts, prompt: string): PreparedRequest {
  return {
    system,
    prompt,
    copyText: buildCopyText(system, prompt),
    exchanges: 1,
    items: 1,
    omittedItems: 0,
    chars: system.join("").length + prompt.length,
  };
}

const WITH_REFERENCE = requestOf(["Instructions", "Tables"], "Prompt");
const WITHOUT_REFERENCE = requestOf(["Instructions"], "Prompt");

function readyWith(rescan: PrepareReady["rescan"]): PrepareReady {
  return {
    status: "ready",
    request: WITH_REFERENCE,
    rescan,
    rehydration: new Map(),
    notes: { lengthsOnly: 0, blocked: [], truncated: null },
  };
}

describe("isEdited", () => {
  it("should tell whether any part differs", () => {
    expect(isEdited(NO_EDITS)).toBe(false);
    expect(isEdited({ userTurn: "x" })).toBe(true);
  });
});

describe("editPart", () => {
  it("should record a changed part", () => {
    expect(editPart(NO_EDITS, WITH_REFERENCE, "userTurn", "Changed")).toEqual({
      userTurn: "Changed",
    });
    expect(editPart(NO_EDITS, WITH_REFERENCE, "systemPrompt", "Changed")).toEqual({
      systemPrompt: "Changed",
    });
    expect(editPart(NO_EDITS, WITH_REFERENCE, "appReference", "Changed")).toEqual({
      appReference: "Changed",
    });
  });

  it("should forget a part typed back to its original, keeping the others", () => {
    const edits: PromptEdits = { userTurn: "Changed", systemPrompt: "Changed too" };
    expect(editPart(edits, WITH_REFERENCE, "userTurn", "Prompt")).toEqual({
      systemPrompt: "Changed too",
    });
    expect(editPart({ appReference: "x" }, WITH_REFERENCE, "appReference", "Tables")).toEqual({});
  });

  it("should record any reference text when the request has none", () => {
    expect(editPart(NO_EDITS, WITHOUT_REFERENCE, "appReference", "Tables")).toEqual({
      appReference: "Tables",
    });
  });
});

describe("applyEdits", () => {
  it("should return the same request when nothing was edited", () => {
    expect(applyEdits(WITH_REFERENCE, NO_EDITS)).toBe(WITH_REFERENCE);
  });

  it("should rebuild the system parts, the prompt, the copy text and the size", () => {
    const edited = applyEdits(WITH_REFERENCE, {
      systemPrompt: "I",
      userTurn: "P",
      appReference: "T",
    });
    expect(edited).toEqual({
      ...WITH_REFERENCE,
      system: ["I", "T"],
      prompt: "P",
      copyText: buildCopyText(["I", "T"], "P"),
      chars: 3,
    });
  });

  it("should keep a single system part when the request has no reference", () => {
    expect(applyEdits(WITHOUT_REFERENCE, { userTurn: "P" }).system).toEqual(["Instructions"]);
  });
});

describe("checkEdits", () => {
  const passes = jest.fn<ReturnType<PrepareReady["rescan"]>, Parameters<PrepareReady["rescan"]>>(
    () => ({ ok: true }),
  );

  beforeEach(() => passes.mockClear());

  it("should pass an unedited request without scanning", () => {
    expect(checkEdits(readyWith(passes), WITH_REFERENCE, NO_EDITS, null)).toEqual({ ok: true });
    expect(passes).not.toHaveBeenCalled();
  });

  it("should scan an edited request with its parts and the key", () => {
    const edits = { userTurn: "P" };
    const request = applyEdits(WITH_REFERENCE, edits);
    expect(checkEdits(readyWith(passes), request, edits, "sk")).toEqual({ ok: true });
    expect(passes).toHaveBeenCalledWith({ system: ["Instructions", "Tables"], prompt: "P" }, "sk");
  });

  it("should report the hits of the scan", () => {
    const hits = [{ rule: "R1" as const, where: "copyText" as const, excerpt: "e0...(16)" }];
    const edits = { userTurn: "P" };
    expect(
      checkEdits(
        readyWith(() => ({ ok: false, hits })),
        applyEdits(WITH_REFERENCE, edits),
        edits,
        null,
      ),
    ).toEqual({ ok: false, reason: "leak-scan", hits });
  });

  it("should refuse an empty part before scanning", () => {
    [{ userTurn: " " }, { systemPrompt: "" }, { appReference: "\n" }].forEach(edits => {
      expect(checkEdits(readyWith(passes), applyEdits(WITH_REFERENCE, edits), edits, null)).toEqual(
        { ok: false, reason: "empty-edit", hits: [] },
      );
    });
    expect(passes).not.toHaveBeenCalled();
  });

  it("should refuse a prompt that is too large before scanning", () => {
    const edits = { userTurn: "x".repeat(60_000) };
    expect(checkEdits(readyWith(passes), applyEdits(WITH_REFERENCE, edits), edits, null)).toEqual({
      ok: false,
      reason: "too-large",
      hits: [],
    });
    expect(passes).not.toHaveBeenCalled();
  });

  it("should accept a request without reference when it is small", () => {
    const edits = { userTurn: "P2" };
    expect(
      checkEdits(readyWith(passes), applyEdits(WITHOUT_REFERENCE, edits), edits, null),
    ).toEqual({ ok: true });
  });
});
