import { parsePath, renderPath } from "./derivationPath";
import { DERIVATION_TEMPLATES, H, levelsOf, pathBytes } from "../../fixtures/redaction";
import type { PNode } from "./types";

const SAMPLE_ACCOUNT = 7;

function shapeOf(node: PNode): string {
  if (node.t !== "path") throw new Error("not a path");
  return node.segments
    .map(segment =>
      segment.kind === "literal" ? segment.text : `[${segment.cls}]${segment.hardened ? "'" : ""}`,
    )
    .join("/");
}

const render = (template: string): string => shapeOf(renderPath(levelsOf(template)));

describe("parsePath", () => {
  it("should read the level count and every uint32 big-endian level", () => {
    const data = Uint8Array.from([0xaa, ...pathBytes([H(44), H(60), 5])]);
    expect(parsePath(data, 1)).toEqual({ levels: [H(44), H(60), 5], end: 14 });
  });

  it.each([
    ["zero levels", [0]],
    ["eleven levels", pathBytes(new Array(11).fill(1))],
    ["a truncated level", pathBytes([H(44), H(60)]).slice(0, 8)],
    ["no data", []],
  ])("should reject %s", (_, bytes) => {
    expect(parsePath(Uint8Array.from(bytes), 0)).toBeNull();
  });

  it("should accept ten levels", () => {
    expect(parsePath(Uint8Array.from(pathBytes(new Array(10).fill(3))), 0)?.levels).toHaveLength(
      10,
    );
  });
});

describe("renderPath", () => {
  it.each(DERIVATION_TEMPLATES)(
    "should never render the account of the %s template as a literal",
    (_, template) => {
      const segments = render(template).split("/");
      const literalAccount = segments.some(
        segment => segment === String(SAMPLE_ACCOUNT) || segment === `${SAMPLE_ACCOUNT}'`,
      );
      expect(literalAccount).toBe(false);
      expect(segments).toHaveLength(levelsOf(template).length);
    },
  );

  it.each([
    ["44'/60'/7'/0/123", "44'/60'/[Acct]'/0/[Idx]"],
    ["49'/0'/7'/1/123", "49'/0'/[Acct]'/1/[Idx]"],
    ["44'/60'/0'/7", "44'/60'/[Acct]'/[Chg]"],
    ["44'/60'/0'/1", "44'/60'/[Acct]'/[Chg]"],
    ["44'/784'/7'/0'/0'", "44'/784'/[Acct]'/[Chg]'/[Idx]'"],
    ["44'/354'/7'/0'/123'", "44'/354'/[Acct]'/[Chg]'/[Idx]'"],
    ["44'/607'/0'/0'/7'/0'", "44'/607'/[Acct]'/[Chg]'/[Idx]'/[Lvl6]'"],
    ["44/3030", "[Purpose]/[Coin]"],
    ["7", "[Purpose]"],
    ["1852'/1815'/7'/0/123", "1852'/1815'/[Acct]'/[Chg]/[Idx]"],
    ["48'/0'/7'/2'", "48'/0'/[Acct]'/[Chg]'"],
    ["45'/0'/7'/0/1", "[Purpose]'/[Coin]'/[Acct]'/[Chg]/[Idx]"],
    ["44'/60/7'/0/1", "44'/[Coin]/[Acct]'/[Chg]/[Idx]"],
    ["44'/60'/7'/2/1", "44'/60'/[Acct]'/[Chg]/[Idx]"],
    ["44'/60'/7/0/1", "44'/60'/[Acct]/[Chg]/[Idx]"],
    ["44'/60'/7'/0/1/2/3/4/5/6", "44'/60'/[Acct]'/[Chg]/[Idx]/[Lvl6]/[Lvl7]/[Lvl8]/[Lvl9]/[Lvl10]"],
  ])("should render %s as %s", (path, expected) => {
    expect(render(path)).toBe(expected);
  });

  it("should hide a hardened coin type that no known currency uses", () => {
    const unknownCoin = 0x7eadbeef;
    const path = renderPath([H(44), H(unknownCoin), H(3), 0, 5]);
    expect(shapeOf(path)).toBe("44'/[Coin]'/[Acct]'/0/[Idx]");
    expect(path.t === "path" && path.segments[1]).toMatchObject({
      kind: "level",
      cls: "Coin",
      value: unknownCoin,
    });
  });

  it("should keep the change level literal only in the canonical five-level shape", () => {
    expect(render("44'/60'/7'/0/123")).toContain("/0/");
    expect(render("44'/60'/7'/0/123/4")).toBe("44'/60'/[Acct]'/[Chg]/[Idx]/[Lvl6]");
  });

  it("should carry each hidden level's unhardened value and level number", () => {
    const path = renderPath([H(44), H(60), H(7), 0, 123]);
    expect(path.t === "path" && path.segments[2]).toEqual({
      kind: "level",
      cls: "Acct",
      level: 3,
      value: 7,
      hardened: true,
    });
  });
});
