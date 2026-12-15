import { hasOwnKey } from "./hasOwnKey";
import { createOpaqueHandleKind } from "./opaqueHandle";

describe("createOpaqueHandleKind", () => {
  it("wraps two parts in distinct handles with increasing ids", () => {
    const kind = createOpaqueHandleKind<"Thing", string>("Thing");

    const first = kind.wrap("a");
    const second = kind.wrap("b");

    expect(first).not.toBe(second);
    expect(first).toEqual({ kind: "Thing", handleId: 1 });
    expect(second).toEqual({ kind: "Thing", handleId: 2 });
    expect(Object.isFrozen(first)).toBe(true);
  });

  it("unwraps the parts of a handle", () => {
    const kind = createOpaqueHandleKind<"Thing", { value: number }>("Thing");
    const parts = { value: 1 };

    expect(kind.unwrap(kind.wrap(parts))).toBe(parts);
  });

  it("throws, naming the kind and the id, on a handle another kind made", () => {
    const things = createOpaqueHandleKind<"Thing", string>("Thing");
    const other = createOpaqueHandleKind<"Other", string>("Other");
    other.wrap("skipped id");
    const foreign = other.wrap("x");

    expect(() => things.unwrap(foreign as never)).toThrow("Unknown Thing #2");
  });

  it("throws on a value that is not a handle", () => {
    const kind = createOpaqueHandleKind<"Thing", string>("Thing");

    expect(() => kind.unwrap({ kind: "Thing" })).toThrow("Unknown Thing (not a handle)");
  });

  it("recognizes the handles it made and nothing else", () => {
    const kind = createOpaqueHandleKind<"Thing", string>("Thing");
    const handle = kind.wrap("a");

    expect(kind.is(handle)).toBe(true);
    expect(kind.is({ kind: "Thing", handleId: 1 })).toBe(false);
    expect(kind.is(null)).toBe(false);
    expect(kind.is("Thing")).toBe(false);
  });
});

describe("hasOwnKey", () => {
  it("accepts an own property, whatever it holds", () => {
    expect(hasOwnKey({ key: undefined }, "key")).toBe(true);
  });

  it("ignores an inherited property", () => {
    expect(hasOwnKey(Object.create({ key: 1 }), "key")).toBe(false);
  });

  it("rejects what is not an object", () => {
    expect(hasOwnKey(null, "key")).toBe(false);
    expect(hasOwnKey("key", "key")).toBe(false);
  });
});
