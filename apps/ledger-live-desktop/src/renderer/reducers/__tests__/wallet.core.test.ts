import {
  AccountIdSchema,
  accountsSlice,
  initialAccountsState,
  legacyAccountsSynced,
  remoteAccountsAdded,
} from "@domain/entity-account";
import { importRemoteAccounts } from "@domain/entity-account/cloud-sync";
import { computeAccountUUID } from "@domain/entity-account/schema.mock";
import { setContacts } from "@domain/entity-contact";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { fromLegacyAccount } from "@ledgerhq/live-common/account/accountDescriptor";
import { mockContact, mockEmptyContacts } from "@domain/entity-contact/schema.mock";
import {
  exportWalletState,
  importWalletState,
  initialState,
  walletStateExportShouldDiffer,
} from "../wallet.core";

const entryOf = (seed: string) => {
  const account = genAccount(seed);
  const descriptor = fromLegacyAccount(account);
  return { account, accountUUID: computeAccountUUID(descriptor), descriptor };
};

describe("wallet persistence", () => {
  const contacts = {
    contacts: [...mockEmptyContacts(), mockContact({ id: "contact-ada", name: "Ada" })],
  };
  const accountEntries = initialAccountsState;

  it("exports Contacts with the wallet state", () => {
    expect(exportWalletState({ wallet: initialState, contacts, accountEntries }).contacts).toEqual(
      contacts.contacts,
    );
  });

  it("persists when Contacts change", () => {
    expect(
      walletStateExportShouldDiffer(
        { wallet: initialState, contacts: { contacts: mockEmptyContacts() }, accountEntries },
        { wallet: initialState, contacts, accountEntries },
      ),
    ).toBe(true);
  });

  it("exports the remote-only accounts, not the ones a legacy account backs", () => {
    const { account, ...held } = entryOf("held");
    const { account: _, ...remote } = entryOf("remote");
    const withLegacy = accountsSlice.reducer(
      initialAccountsState,
      legacyAccountsSynced([{ ...held, legacyId: AccountIdSchema.parse(account.id) }]),
    );
    const state = accountsSlice.reducer(withLegacy, remoteAccountsAdded([remote]));

    const { remoteAccounts } = exportWalletState({
      wallet: initialState,
      contacts,
      accountEntries: state,
    });

    expect(importRemoteAccounts(remoteAccounts)).toEqual([remote]);
    expect(
      walletStateExportShouldDiffer(
        { wallet: initialState, contacts, accountEntries: withLegacy },
        { wallet: initialState, contacts, accountEntries: state },
      ),
    ).toBe(true);
  });

  it("does not persist when only the legacy-backed accounts change, as at boot", () => {
    const { account, ...held } = entryOf("held");
    const withLegacy = accountsSlice.reducer(
      initialAccountsState,
      legacyAccountsSynced([{ ...held, legacyId: AccountIdSchema.parse(account.id) }]),
    );

    expect(
      walletStateExportShouldDiffer(
        { wallet: initialState, contacts, accountEntries },
        { wallet: initialState, contacts, accountEntries: withLegacy },
      ),
    ).toBe(false);
  });

  it("restores the persisted remote-only accounts", () => {
    const { account: _, ...remote } = entryOf("remote");
    const { remoteAccounts } = exportWalletState({
      wallet: initialState,
      contacts,
      accountEntries: accountsSlice.reducer(initialAccountsState, remoteAccountsAdded([remote])),
    });
    const dispatch = jest.fn();

    importWalletState({ remoteAccounts })(dispatch);

    expect(dispatch).toHaveBeenCalledWith(remoteAccountsAdded([remote]));
  });

  it("seeds the accounts a version without remoteAccounts failed to import", () => {
    const v1 = [genAccount("imported"), genAccount("failed")].map(account => ({
      id: account.id,
      currencyId: account.currency.id,
      freshAddress: account.freshAddress,
      seedIdentifier: account.seedIdentifier,
      derivationMode: account.derivationMode,
      index: account.index,
    }));
    const dispatch = jest.fn();

    importWalletState({
      walletSyncState: { data: { accounts: v1 }, version: 3 },
      nonImportedAccountInfos: [{ id: v1[1].id, attempts: 2, attemptsLastTimestamp: 0 }],
    })(dispatch);

    const seeded = dispatch.mock.calls
      .map(([action]) => action)
      .find(action => remoteAccountsAdded.match(action));
    expect(seeded?.payload).toHaveLength(1);
  });

  it("restores persisted Contacts", () => {
    const dispatch = jest.fn();

    importWalletState({ contacts: contacts.contacts })(dispatch);

    expect(dispatch).toHaveBeenCalledWith(setContacts(contacts.contacts));
  });
});
