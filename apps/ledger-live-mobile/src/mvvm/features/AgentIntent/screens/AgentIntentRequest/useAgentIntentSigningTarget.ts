import { shallowEqual } from "react-redux";
import { accountsSlice, type AccountUUID } from "@domain/entity-account";
import { selectAccountReceive } from "@domain/entity-account-receive";
import type {
  AgentIntentSendOperation,
  AgentIntentSwapOperation,
} from "@domain/entity-agent-intent";
import { fromDescriptorPath } from "@domain/entity-derivation-path";
import { useAccountDataBatch } from "@features/platform-account-data";
import type { AgentIntentTransactionSigner } from "@features/platform-intent-agent-intent-sign";
import type { Account } from "@ledgerhq/types-live";
import { useSelector } from "~/context/hooks";
import { accountSelector } from "~/reducers/accounts";
import type { State } from "~/reducers/types";
import { getAgentIntentSigning } from "../../utils/agentIntentSigning";

export type AgentIntentSigningTarget = Readonly<{
  account: Account;
  derivationPath: string;
  signer: AgentIntentTransactionSigner;
}>;

const { selectAccountEntries, selectAccountLegacyId } = accountsSlice.getSelectors(
  (state: State) => state.accountEntries,
);

const NO_ACCOUNTS: AccountUUID[] = [];

export function useAgentIntentSigningTarget(
  operation: AgentIntentSendOperation | AgentIntentSwapOperation | undefined,
): AgentIntentSigningTarget | undefined {
  const network = operation?.network;
  const accountUUIDs = useSelector(
    state =>
      network
        ? selectAccountEntries(state)
            .filter(entry => entry.descriptor.network === network)
            .map(entry => entry.accountUUID)
        : NO_ACCOUNTS,
    shallowEqual,
  );
  useAccountDataBatch("receive", accountUUIDs);
  const receives = useSelector(
    state => accountUUIDs.map(uuid => selectAccountReceive(state, uuid)),
    shallowEqual,
  );

  const legacyIds = useSelector(
    state => accountUUIDs.map(uuid => selectAccountLegacyId(state, uuid)),
    shallowEqual,
  );
  const accounts = useSelector(
    state =>
      legacyIds.map(accountId => (accountId ? accountSelector(state, { accountId }) : undefined)),
    shallowEqual,
  );

  if (!operation) return undefined;
  const index = accounts.findIndex((account, i) => {
    const address = receives[i]?.address;
    const signing = account && getAgentIntentSigning(account.currency.family);
    return !!signing && address !== undefined && signing.isSender(address, operation.sender);
  });
  const account = accounts[index];
  const path = receives[index]?.verification?.path;
  const signing = account && getAgentIntentSigning(account.currency.family);
  if (!account || !path || !signing) return undefined;
  return { account, derivationPath: fromDescriptorPath(path), signer: signing.signer };
}
