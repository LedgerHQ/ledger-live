import { create } from "superstruct";
import { StakeAccountInfo, StakeHistoryEntry } from "../account/stake";

const PUBKEY = "11111111111111111111111111111111";

describe("parsed account numbers", () => {
  it("reads the bigint lockup and credits Kit returns for a stake account", () => {
    const info = create(
      {
        meta: {
          rentExemptReserve: "2282880",
          authorized: { staker: PUBKEY, withdrawer: PUBKEY },
          lockup: { unixTimestamp: 1700000000n, epoch: 5n, custodian: PUBKEY },
        },
        stake: {
          delegation: {
            voter: PUBKEY,
            stake: "1000",
            activationEpoch: "1",
            deactivationEpoch: "18446744073709551615",
          },
          creditsObserved: 123456n,
        },
      },
      StakeAccountInfo,
    );

    expect(info.meta.lockup).toMatchObject({ unixTimestamp: 1700000000, epoch: 5 });
    expect(info.stake?.creditsObserved).toBe(123456);
  });

  it("reads a stake history entry given as bigint or as number", () => {
    const fromBigint = create(
      { epoch: 7n, effective: 10n, activating: 0n, deactivating: 0n },
      StakeHistoryEntry,
    );
    const fromNumber = create(
      { epoch: 7, effective: 10, activating: 0, deactivating: 0 },
      StakeHistoryEntry,
    );

    expect(fromBigint.effective.toString()).toBe("10");
    expect(fromNumber.effective.toString()).toBe("10");
  });
});
