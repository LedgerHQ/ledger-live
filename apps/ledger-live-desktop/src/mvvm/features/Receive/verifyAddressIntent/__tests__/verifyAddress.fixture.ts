import { remoteAccountsAdded, accountsSlice } from "@domain/entity-account";
import { toDescriptorPath } from "@domain/entity-derivation-path";
import { mockAccountReceive } from "@domain/entity-account-receive/schema.mock";
import { CryptoOrTokenCurrencyIdSchema } from "@domain/entity-currency";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { VerifyAddressSelection } from "@features/flow-receive";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { fromLegacyAccount } from "@ledgerhq/live-common/account/accountDescriptor";
import { computeAccountUUID } from "@domain/entity-account/schema.mock";

export function verifyFixture(currencyId: string) {
  const account = genAccount(`receive-verify-${currencyId}`, {
    currency: getCryptoCurrencyById(currencyId),
  });
  const descriptor = fromLegacyAccount(account);
  const accountUUID = computeAccountUUID(descriptor);
  const { verification } = mockAccountReceive({
    address: account.freshAddress,
    verification: {
      type: "address",
      path: toDescriptorPath(account.freshAddressPath),
      address: account.freshAddress,
    },
  });

  const selection: VerifyAddressSelection = {
    accountUUID,
    assetId: CryptoOrTokenCurrencyIdSchema.parse(currencyId),
    verification: verification!,
  };
  const state = {
    accounts: [],
    accountEntries: accountsSlice.reducer(
      undefined,
      remoteAccountsAdded([{ accountUUID, descriptor }]),
    ),
  };

  return { account, selection, state };
}

export const {
  account: VERIFY_ACCOUNT,
  selection: VERIFY_SELECTION,
  state: VERIFY_ACCOUNT_STATE,
} = verifyFixture("ethereum");
