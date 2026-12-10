import { App18IdentitySeedMismatchError } from "../errors";
import { app18SeedGuard } from "./app18SeedGuard";

const listing = (...roots: string[]) =>
  Object.fromEntries(roots.map(root => [root, { "m/": ["pubkey"], "m/0'/16'/0'": ["pubkey"] }]));

describe("app18SeedGuard", () => {
  it("should not guard when the Ledger Sync root is unknown", () => {
    expect(app18SeedGuard({})).toBeUndefined();
  });

  it("should let the Ledger Sync root through, whatever its case", () => {
    const guard = app18SeedGuard({ ledgerSyncRootId: "ROOT-1" });

    expect(() => guard?.(listing("root-1"))).not.toThrow();
  });

  it("should refuse another seed's root", () => {
    const guard = app18SeedGuard({ ledgerSyncRootId: "root-1" });

    expect(() => guard?.(listing("root-2"))).toThrow(App18IdentitySeedMismatchError);
  });

  it("should refuse a seed without a trustchain, which the SDK would create", () => {
    const guard = app18SeedGuard({ ledgerSyncRootId: "root-1" });

    expect(() => guard?.({})).toThrow(App18IdentitySeedMismatchError);
  });

  it("should judge the root the SDK picks, the last one listing the root path", () => {
    const guard = app18SeedGuard({ ledgerSyncRootId: "root-1" });

    expect(() => guard?.(listing("root-1", "root-2"))).toThrow(App18IdentitySeedMismatchError);
    expect(() => guard?.(listing("root-2", "root-1"))).not.toThrow();
  });

  it("should ignore entries without the root path", () => {
    const guard = app18SeedGuard({ ledgerSyncRootId: "root-1" });

    expect(() =>
      guard?.({ ...listing("root-1"), other: { "m/0'/16'/0'": ["pubkey"] } }),
    ).not.toThrow();
  });
});
