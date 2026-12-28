import {
  Button,
  Divider,
  Spot,
  Subheader,
  SubheaderCount,
  SubheaderRow,
  SubheaderTitle,
} from "@ledgerhq/lumen-ui-react";
import { Trash, Wallet } from "@ledgerhq/lumen-ui-react/symbols";
import type { MockAccountsToolAccount } from "../../types";
import { AccountRow } from "../AccountRow/AccountRow";

type AccountsListProps = Readonly<{
  accounts: readonly MockAccountsToolAccount[];
  onRemove: (accountUUIDs: readonly string[]) => void;
}>;

export function AccountsList({ accounts, onRemove }: AccountsListProps) {
  return (
    <>
      <Subheader className="px-16 pt-12 pb-8 shrink-0">
        <SubheaderRow>
          <SubheaderTitle>Mock accounts</SubheaderTitle>
          <SubheaderCount value={accounts.length} />
          <Button
            appearance="red"
            size="sm"
            icon={Trash}
            disabled={accounts.length === 0}
            onClick={() => onRemove(accounts.map(({ accountUUID }) => accountUUID))}
            className="ms-auto shrink-0"
          >
            Remove all
          </Button>
        </SubheaderRow>
      </Subheader>

      <div className="scrollbar-custom flex-1 overflow-y-auto px-16 pb-16 [scrollbar-gutter:stable]">
        {accounts.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-8 py-32 text-center">
            <Spot icon={Wallet} size={48} />
            <p className="body-2-semi-bold text-base">No mock account.</p>
            <p className="body-3 text-muted">Pick an asset above and click Generate to add one.</p>
          </div>
        ) : (
          <div className="flex flex-col">
            {accounts.map((account, index) => (
              <div key={account.accountUUID}>
                {index > 0 ? <Divider /> : null}
                <AccountRow account={account} onRemove={uuid => onRemove([uuid])} />
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
