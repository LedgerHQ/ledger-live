/* eslint-disable @typescript-eslint/consistent-type-assertions */
import {
  ACCOUNT_ADDRESS,
  buildDelegation,
  DELEGATION_CONTRACT,
} from "@ledgerhq/coin-multiversx/test/fixtures";
import type { MultiversXAccount } from "@ledgerhq/coin-multiversx/types";
import type { Operation as CoreOperation } from "@ledgerhq/coin-module-framework/api/types";
import type { Account, AccountRaw, OperationExtra, OperationExtraRaw } from "@ledgerhq/types-live";
import BigNumber from "bignumber.js";
import { getAccountRawAssignHooks } from "../../bridge/generic-coin-framework/accountRawAssign";
import { adaptCoreOperationToLiveOperation } from "../../bridge/generic-coin-framework/utils";

const multiversxResources: MultiversXAccount["multiversxResources"] = {
  nonce: 42,
  isGuarded: true,
  delegations: [
    {
      ...buildDelegation("1000000000000000000"),
      userUndelegatedList: [
        { amount: "100", seconds: 3600 },
        { amount: "200", seconds: 86400 },
      ],
    },
  ],
};

async function roundTripAccount(account: Partial<Account>) {
  const hooks = await getAccountRawAssignHooks("multiversx");
  const accountRaw = {} as AccountRaw;
  hooks.assignToAccountRaw?.(account as Account, accountRaw);

  const persisted = JSON.parse(JSON.stringify(accountRaw)) as AccountRaw;
  const revived = {} as Account;
  hooks.assignFromAccountRaw?.(persisted, revived);

  return revived;
}

describe("multiversx accountRawAssign", () => {
  it("round trips multiversxResources unchanged", async () => {
    const revived = await roundTripAccount({ multiversxResources } as Partial<MultiversXAccount>);

    expect((revived as MultiversXAccount).multiversxResources).toEqual(multiversxResources);
  });

  it("keeps the generic stakingResources alongside multiversxResources", async () => {
    const revived = await roundTripAccount({
      multiversxResources,
      stakingResources: {
        delegations: [],
        unbondings: [],
        redelegations: [],
        delegatedBalance: new BigNumber(100),
        pendingRewardsBalance: new BigNumber(7),
        unbondingBalance: new BigNumber(0),
      },
    } as unknown as Partial<Account>);

    expect(revived).toMatchObject({
      multiversxResources: { nonce: 42 },
      stakingResources: { pendingRewardsBalance: new BigNumber(7) },
    });
  });

  it("revives the staking amount as a BigNumber and keeps the other keys", async () => {
    const hooks = await getAccountRawAssignHooks("multiversx");

    const extraRaw = {
      amount: "1000000000000000000",
      contract: DELEGATION_CONTRACT,
      ledgerOpType: "UNDELEGATE",
    };

    const extra = hooks.fromOperationExtraRaw?.(extraRaw as OperationExtraRaw);

    expect(extra).toEqual({
      ...extraRaw,
      amount: new BigNumber("1000000000000000000"),
    });
    expect(hooks.toOperationExtraRaw?.(extra)).toEqual(extraRaw);
  });

  it("round trips a staking operation's amount as a BigNumber and keeps its contract", async () => {
    const hooks = await getAccountRawAssignHooks("multiversx");

    const extra: OperationExtra = {
      amount: new BigNumber("1000000000000000000"),
      contract: DELEGATION_CONTRACT,
    };

    const persisted = JSON.parse(JSON.stringify(hooks.toOperationExtraRaw?.(extra)));
    const revived = hooks.fromOperationExtraRaw?.(persisted) as Record<string, unknown>;

    expect(persisted).toMatchObject({ amount: "1000000000000000000" });
    expect(revived.amount).toStrictEqual(new BigNumber("1000000000000000000"));
    expect(revived.contract).toBe(DELEGATION_CONTRACT);
  });

  it("revives amount as a BigNumber on a freshly synced staking operation", async () => {
    const hooks = await getAccountRawAssignHooks("multiversx");

    const coreOperation: CoreOperation = {
      id: "op1",
      asset: { type: "native" },
      type: "WITHDRAW_UNBONDED",
      value: 0n,
      senders: [ACCOUNT_ADDRESS],
      recipients: [DELEGATION_CONTRACT],
      tx: {
        hash: "hash1",
        fees: 1n,
        date: new Date("2026-01-01"),
        failed: false,
        block: {
          hash: "blockhash1",
          height: 1,
          time: new Date("2026-01-01"),
        },
      },
      details: {
        amount: "1000000000000000000",
        familyExtra: { amount: "1000000000000000000", contract: DELEGATION_CONTRACT },
      },
    };

    const operation = adaptCoreOperationToLiveOperation(
      "accountId",
      coreOperation,
      hooks.fromOperationExtraRaw,
    );

    expect((operation.extra as Record<string, unknown>).amount).toStrictEqual(
      new BigNumber("1000000000000000000"),
    );
    expect(operation.extra).toMatchObject({ contract: DELEGATION_CONTRACT });
  });
});
