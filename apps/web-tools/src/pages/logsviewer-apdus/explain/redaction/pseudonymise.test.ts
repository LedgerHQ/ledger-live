import { canonicalise, canonicalText } from "./canonical";
import { renderPath } from "./derivationPath";
import {
  H,
  TAG,
  constantSign,
  deterministicSign,
  exportedBytes,
  hex,
  patternBytes,
} from "../../fixtures/redaction";
import { PseudonymCollisionError } from "../../errors";
import { pseudonymise } from "./pseudonymise";
import type { Canonical, Fields, PNode, Projection } from "./types";

const ADDRESS = patternBytes(20, 21);

const secret = (cls: "Address" | "AppName" | "Data", value: Canonical | null): PNode => ({
  t: "secret",
  cls,
  value: value as Canonical,
});

const projectionOf = (entries: Fields): Projection => ({
  root: { t: "obj", entries },
  apps: [],
  rawData: [],
  declassified: [],
  stats: { exchanges: 0, items: 0, lengthsOnly: 0, blocked: [], truncation: null },
});

const run = async (entries: Fields, sign = deterministicSign()) =>
  pseudonymise(projectionOf(entries), sign);

describe("pseudonymise", () => {
  it("should give one tag to every encoding of one value", async () => {
    const { payload } = await run([
      ["fromBytes", secret("Address", canonicalise(ADDRESS))],
      ["fromHex", secret("Address", canonicalise(`0x${hex(ADDRESS).toUpperCase()}`))],
      ["fromExport", secret("Address", canonicalise(exportedBytes(ADDRESS)))],
    ]);
    const values = Object.values(payload as Record<string, string>);
    expect(new Set(values).size).toBe(1);
    expect(values[0]).toMatch(new RegExp(`^\\[Address#${TAG}:REDACTED bytes=20\\]$`));
  });

  it("should give different tags to different values and keep sizes", async () => {
    const { payload } = await run([
      ["first", secret("Data", canonicalise(Uint8Array.from([1])))],
      ["second", secret("Data", canonicalise(Uint8Array.from([2, 3])))],
      ["name", secret("AppName", canonicalText("Alice's App"))],
    ]);
    const record = payload as Record<string, string>;
    expect(record.first).not.toBe(record.second);
    expect(record.second).toMatch(/bytes=2\]$/);
    expect(record.name).toMatch(new RegExp(`^\\[AppName#${TAG}:REDACTED chars=11\\]$`));
  });

  it("should keep bytes and text domains apart", async () => {
    const { payload } = await run([
      ["bytes", secret("Data", canonicalise(Uint8Array.from([0x00, 0x41])))],
      ["text", secret("Data", canonicalText("A"))],
    ]);
    const record = payload as Record<string, string>;
    expect(record.bytes.slice(6, 14)).not.toBe(record.text.slice(6, 14));
  });

  it("should give unrelated tags with two different keys", async () => {
    const entries: Fields = [["value", secret("Data", canonicalise(ADDRESS))]];
    const first = await run(entries, deterministicSign("first"));
    const second = await run(entries, deterministicSign("second"));
    expect(first.payload).not.toEqual(second.payload);
  });

  it("should fail closed when two values collide on one tag", async () => {
    await expect(
      run(
        [
          ["first", secret("Data", canonicalise(Uint8Array.from([1])))],
          ["second", secret("Data", canonicalise(Uint8Array.from([2])))],
        ],
        constantSign,
      ),
    ).rejects.toBeInstanceOf(PseudonymCollisionError);
  });

  it("should tag each path level in its own domain", async () => {
    const { payload } = await run([
      ["path", renderPath([H(44), H(60), H(0), 0, 0])],
      ["same", renderPath([H(44), H(60), H(0), 1, 0])],
    ]);
    const record = payload as Record<string, string>;
    const pattern = new RegExp(`^m/44'/60'/\\[Acct#(${TAG})\\]'/0/\\[Idx#(${TAG})\\]$`);
    const [, account, index] = pattern.exec(record.path) as RegExpExecArray;
    expect(account).not.toBe(index);
    expect(record.same.startsWith(`m/44'/60'/[Acct#${account}]'/1/`)).toBe(true);
  });

  it("should build a local map from placeholders to displayable values", async () => {
    const { payload, rehydration } = await run([
      ["bytes", secret("Data", canonicalise(Uint8Array.from([0xab])))],
      ["text", secret("AppName", canonicalText("Alice's App"))],
      ["path", renderPath([H(44), H(60), H(7)])],
    ]);
    const record = payload as Record<string, string>;
    expect(rehydration.get(record.bytes)).toBe("0xab");
    expect(rehydration.get(record.text)).toBe("Alice's App");
    const accountPlaceholder = /\[Acct#[0-9A-Z]{8}\]/.exec(record.path)?.[0] as string;
    expect(rehydration.get(accountPlaceholder)).toBe("7");
  });

  it("should copy literals, arrays and objects without leaving any secret object behind", async () => {
    const { payload } = await run([
      ["literal", { t: "lit", v: 5 }],
      [
        "list",
        {
          t: "arr",
          items: [{ t: "lit", v: "a" }, secret("Data", canonicalise(Uint8Array.from([9])))],
        },
      ],
      ["nested", { t: "obj", entries: [["flag", { t: "lit", v: true }]] }],
    ]);
    expect(payload).toEqual({
      literal: 5,
      list: ["a", expect.stringMatching(/^\[Data#/)],
      nested: { flag: true },
    });
    expect(JSON.stringify(payload)).not.toContain('"t"');
  });
});
