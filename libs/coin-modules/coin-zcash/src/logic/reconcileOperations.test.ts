import { reconcileOperations, type ReconcilableOperation } from "./reconcileOperations";

const op = (overrides: Partial<ReconcilableOperation> & { id?: string } = {}) => ({
  id: "op-1",
  hash: "tx-1",
  type: "OUT",
  recipients: [] as string[],
  extra: {} as Record<string, unknown>,
  ...overrides,
});

describe("reconcileOperations", () => {
  it("drops a shielded twin with the same hash and direction and keeps the transparent operation", () => {
    const transparent = op({ id: "tx-1-OUT", hash: "tx-1", type: "OUT" });
    const shielded = op({
      id: "tx-1-SHIELDED_TX_IRONWOOD_OUT",
      hash: "tx-1",
      type: "SHIELDED_TX_IRONWOOD_OUT",
    });

    expect(reconcileOperations([transparent, shielded])).toEqual([transparent]);
    expect(reconcileOperations([shielded, transparent])).toEqual([transparent]);
  });

  it("copies missing private metadata and outgoing recipients from the superseded shielded twin", () => {
    const transparent = op({
      id: "tx-1-OUT",
      hash: "tx-1",
      type: "OUT",
      recipients: ["t1change"],
      extra: { inputs: ["utxo-1"] },
    });
    const shielded = op({
      id: "tx-1-SHIELDED_TX_IRONWOOD_OUT",
      hash: "tx-1",
      type: "SHIELDED_TX_IRONWOOD_OUT",
      recipients: ["u1recipient"],
      extra: {
        memo: "private note",
        zcashPrivate: true,
        zcashShielded: true,
        shieldedNullifiers: ["nullifier-1"],
      },
    });

    expect(reconcileOperations([transparent, shielded])).toEqual([
      {
        ...transparent,
        recipients: ["u1recipient"],
        extra: {
          inputs: ["utxo-1"],
          memo: "private note",
          zcashPrivate: true,
          zcashShielded: true,
          shieldedNullifiers: ["nullifier-1"],
        },
      },
    ]);
  });

  it("never overwrites private extra fields the transparent operation already has", () => {
    const transparent = op({
      id: "tx-1-OUT",
      hash: "tx-1",
      type: "OUT",
      extra: { memo: "existing memo" },
    });
    const shielded = op({
      id: "tx-1-SHIELDED_TX_IRONWOOD_OUT",
      hash: "tx-1",
      type: "SHIELDED_TX_IRONWOOD_OUT",
      extra: { memo: "shielded memo", zcashPrivate: true },
    });

    expect(reconcileOperations([transparent, shielded])).toEqual([
      {
        ...transparent,
        extra: { memo: "existing memo", zcashPrivate: true },
      },
    ]);
  });

  it("keeps the transparent recipients when the superseded twin has no recipients or is incoming", () => {
    const transparentOut = op({
      id: "tx-1-OUT",
      hash: "tx-1",
      type: "OUT",
      recipients: ["t1dest"],
    });
    const shieldedOutWithoutRecipients = op({
      id: "tx-1-SHIELDED_TX_IRONWOOD_OUT",
      hash: "tx-1",
      type: "SHIELDED_TX_IRONWOOD_OUT",
      recipients: [],
      extra: { memo: "note" },
    });

    expect(reconcileOperations([transparentOut, shieldedOutWithoutRecipients])).toEqual([
      { ...transparentOut, extra: { memo: "note" } },
    ]);

    const transparentIn = op({
      id: "tx-2-IN",
      hash: "tx-2",
      type: "IN",
      recipients: ["t1self"],
    });
    const shieldedIn = op({
      id: "tx-2-SHIELDED_TX_IRONWOOD_IN",
      hash: "tx-2",
      type: "SHIELDED_TX_IRONWOOD_IN",
      recipients: ["u1self"],
      extra: { memo: "incoming note" },
    });

    expect(reconcileOperations([transparentIn, shieldedIn])).toEqual([
      { ...transparentIn, extra: { memo: "incoming note" } },
    ]);
  });

  it("keeps both legs of opposite-direction self-transfers without copying metadata across them", () => {
    const deshieldedIn = op({ id: "tx-1-IN", hash: "tx-1", type: "IN", extra: {} });
    const deshieldedOut = op({
      id: "tx-1-SHIELDED_TX_IRONWOOD_OUT",
      hash: "tx-1",
      type: "SHIELDED_TX_IRONWOOD_OUT",
      recipients: ["t1self"],
      extra: { memo: "to myself", zcashPrivate: true },
    });

    expect(reconcileOperations([deshieldedIn, deshieldedOut])).toEqual([
      deshieldedIn,
      deshieldedOut,
    ]);

    const shieldedOut = op({ id: "tx-2-OUT", hash: "tx-2", type: "OUT", extra: {} });
    const shieldedIn = op({
      id: "tx-2-SHIELDED_TX_IRONWOOD_IN",
      hash: "tx-2",
      type: "SHIELDED_TX_IRONWOOD_IN",
      extra: { memo: "shield to self" },
    });

    expect(reconcileOperations([shieldedOut, shieldedIn])).toEqual([shieldedOut, shieldedIn]);
  });

  it("keeps operations with different hashes untouched", () => {
    const transparent = op({ id: "tx-1-OUT", hash: "tx-1", type: "OUT" });
    const shielded = op({
      id: "tx-2-SHIELDED_TX_IRONWOOD_OUT",
      hash: "tx-2",
      type: "SHIELDED_TX_IRONWOOD_OUT",
    });

    const input = [transparent, shielded];
    expect(reconcileOperations(input)).toBe(input);
  });
});
