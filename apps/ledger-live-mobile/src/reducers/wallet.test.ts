import {
  accountsSlice,
  initialAccountsState,
  LegacyAccountEntrySchema,
  legacyAccountsSynced,
  remoteAccountsAdded,
} from "@domain/entity-account";
import { mockAccountEntry } from "@domain/entity-account/schema.mock";
import { mockAddressAccountDescriptor } from "@domain/entity-account-descriptor/schema.mock";
import { setContacts } from "@domain/entity-contact";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { mockContact, mockEmptyContacts } from "@domain/entity-contact/schema.mock";
import {
  exportWalletState,
  importWalletState,
  INITIAL_STATE,
  walletStateExportShouldDiffer,
} from "./wallet";

describe("wallet persistence", () => {
  const contacts = {
    contacts: [...mockEmptyContacts(), mockContact({ id: "contact-ada", name: "Ada" })],
  };
  const accountEntries = initialAccountsState;

  it("exports Contacts with the wallet state", () => {
    expect(exportWalletState({ wallet: INITIAL_STATE, contacts, accountEntries }).contacts).toEqual(
      contacts.contacts,
    );
  });

  it("persists when Contacts change", () => {
    expect(
      walletStateExportShouldDiffer(
        { wallet: INITIAL_STATE, contacts: { contacts: mockEmptyContacts() }, accountEntries },
        { wallet: INITIAL_STATE, contacts, accountEntries },
      ),
    ).toBe(true);
  });

  it("restores persisted Contacts", () => {
    const dispatch = jest.fn();

    importWalletState({ contacts: contacts.contacts })(dispatch);

    expect(dispatch).toHaveBeenCalledWith(setContacts(contacts.contacts));
  });

  describe("remote accounts", () => {
    const legacy = LegacyAccountEntrySchema.parse(mockAccountEntry());
    const { legacyId: _, ...remote } = mockAccountEntry({
      descriptor: mockAddressAccountDescriptor({ path: "m/44h/60h/1h/0/0" }),
    });
    const withRemote = accountsSlice.reducer(
      accountsSlice.reducer(undefined, legacyAccountsSynced([legacy])),
      remoteAccountsAdded([remote]),
    );

    it("exports only the remote-only accounts", () => {
      const { remoteAccounts } = exportWalletState({
        wallet: INITIAL_STATE,
        contacts,
        accountEntries: withRemote,
      });
      expect(remoteAccounts).toHaveLength(1);
    });

    it("persists when the accounts change", () => {
      expect(
        walletStateExportShouldDiffer(
          { wallet: INITIAL_STATE, contacts, accountEntries },
          { wallet: INITIAL_STATE, contacts, accountEntries: withRemote },
        ),
      ).toBe(true);
    });

    it("restores the remote-only accounts it exported", () => {
      const { remoteAccounts } = exportWalletState({
        wallet: INITIAL_STATE,
        contacts,
        accountEntries: withRemote,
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

    it("does not seed a wallet state saved with remoteAccounts", () => {
      const dispatch = jest.fn();

      importWalletState({ walletSyncState: { data: null, version: 0 }, remoteAccounts: [] })(
        dispatch,
      );

      expect(dispatch).toHaveBeenCalledWith(remoteAccountsAdded([]));
    });

    it("skips an unreadable persisted value", () => {
      const dispatch = jest.fn();

      importWalletState(JSON.parse('{ "remoteAccounts": "corrupt" }'))(dispatch);

      expect(dispatch).not.toHaveBeenCalled();
    });
  });
});
