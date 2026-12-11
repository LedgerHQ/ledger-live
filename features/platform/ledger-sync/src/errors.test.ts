import { LedgerSyncMembersUnresolvedError } from "./errors";

describe("LedgerSyncMembersUnresolvedError", () => {
  it("should print the key of a stream ref as the query library did", () => {
    const error = new LedgerSyncMembersUnresolvedError([
      "useGetMembers",
      { treeId: "root", streamPath: "m/0'/16'/0'" },
    ]);

    expect(error.message).toBe(
      '["useGetMembers",{"streamPath":"m/0\'/16\'/0\'","treeId":"root"}] data is undefined',
    );
  });

  it("should sort mixed-case keys by UTF-16 code unit, uppercase first", () => {
    const error = new LedgerSyncMembersUnresolvedError([
      "useGetMembers",
      { treeId: "t", Zeta: 1, alpha: 2, Beta: 3, _under: 4 },
    ]);

    expect(error.message).toBe(
      '["useGetMembers",{"Beta":3,"Zeta":1,"_under":4,"alpha":2,"treeId":"t"}] data is undefined',
    );
  });

  it("should print a key without a stream ref", () => {
    const error = new LedgerSyncMembersUnresolvedError(["useGetMembers", null]);

    expect(error.message).toBe('["useGetMembers",null] data is undefined');
    expect(error.name).toBe("LedgerSyncMembersUnresolvedError");
  });
});
