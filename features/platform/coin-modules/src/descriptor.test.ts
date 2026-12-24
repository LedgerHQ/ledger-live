import { toModuleAccountDescriptor } from "./descriptor";

describe("toModuleAccountDescriptor", () => {
  it.each(["m/84h/0h/2h", "m/84H/0H/2H", "m/84'/0'/2'", "84'/0'/2'"])(
    "writes the hardened segments of %s with an apostrophe",
    path => {
      expect(toModuleAccountDescriptor("bitcoin", { key: "xpub", path }, { index: 2 })).toEqual({
        network: "bitcoin",
        index: 2,
        key: "xpub",
        derivationPath: "84'/0'/2'",
      });
    },
  );

  it("keeps the unhardened segments, and defaults to the first account", () => {
    expect(
      toModuleAccountDescriptor("ethereum", { key: "0xabc", path: "m/44h/60h/0h/0/0" }),
    ).toEqual({ network: "ethereum", index: 0, key: "0xabc", derivationPath: "44'/60'/0'/0/0" });
  });
});
