import { initialAvatarState, setAvatar } from "@domain/entity-avatar";
import { mockAvatar } from "@domain/entity-avatar/schema.mock";
import { setContacts } from "@domain/entity-contact";
import { mockContact, mockEmptyContacts } from "@domain/entity-contact/schema.mock";
import {
  exportWalletState,
  importWalletState,
  initialState,
  walletStateExportShouldDiffer,
} from "../wallet.core";

describe("wallet persistence", () => {
  const contacts = {
    contacts: [...mockEmptyContacts(), mockContact({ id: "contact-ada", name: "Ada" })],
  };
  const avatar = mockAvatar();

  it("exports Contacts with the wallet state", () => {
    expect(
      exportWalletState({ wallet: initialState, contacts, avatar: initialAvatarState }).contacts,
    ).toEqual(contacts.contacts);
  });

  it("persists when Contacts change", () => {
    expect(
      walletStateExportShouldDiffer(
        {
          wallet: initialState,
          contacts: { contacts: mockEmptyContacts() },
          avatar: initialAvatarState,
        },
        { wallet: initialState, contacts, avatar: initialAvatarState },
      ),
    ).toBe(true);
  });

  it("restores persisted Contacts", () => {
    const dispatch = jest.fn();

    importWalletState({ contacts: contacts.contacts })(dispatch);

    expect(dispatch).toHaveBeenCalledWith(setContacts(contacts.contacts));
  });

  it("exports the avatar with the wallet state", () => {
    expect(exportWalletState({ wallet: initialState, contacts, avatar }).avatar).toEqual(avatar);
  });

  it("persists when the avatar changes", () => {
    expect(
      walletStateExportShouldDiffer(
        { wallet: initialState, contacts, avatar: initialAvatarState },
        { wallet: initialState, contacts, avatar },
      ),
    ).toBe(true);
  });

  it("restores the persisted avatar", () => {
    const dispatch = jest.fn();

    importWalletState({ avatar })(dispatch);

    expect(dispatch).toHaveBeenCalledWith(setAvatar(avatar));
  });
});
