import React from "react";
import {
  act,
  fireEvent,
  render as renderWithoutI18n,
  screen,
  within,
} from "@testing-library/react";
import { CONTACT_NAME_MAX_LENGTH } from "@domain/entity-contact";
import { mockContact, mockContactAddress, mockMeContact } from "@domain/entity-contact/schema.mock";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { ContactsI18nTestProvider } from "@features/platform-contacts/testing";
import { createContactDetailLedgerWalletAccountsIntent } from "./model/contactDetailSharedState";
import { createContactDetailAddressRowIntent } from "./model/viewModel";
import { ContactDetailView } from "./ContactDetailView";

const render = (ui: React.ReactElement) =>
  renderWithoutI18n(ui, { wrapper: ContactsI18nTestProvider });

const onAddAddress = () => undefined;

const defaultProps = {
  onAddAddress,
  meAvatarUrl: "https://cdn.test/me.png",
};

describe("ContactDetailView", () => {
  let ioCallback: IntersectionObserverCallback;

  beforeEach(() => {
    globalThis.IntersectionObserver = jest
      .fn()
      .mockImplementation((cb: IntersectionObserverCallback) => {
        ioCallback = cb;
        return { observe: jest.fn(), disconnect: jest.fn(), unobserve: jest.fn() };
      }) as unknown as typeof IntersectionObserver;
  });

  function fireIntersection(isIntersecting: boolean) {
    act(() => {
      ioCallback([{ isIntersecting } as IntersectionObserverEntry], {} as IntersectionObserver);
    });
  }

  it("should render the Me empty state", () => {
    render(<ContactDetailView {...defaultProps} contact={mockMeContact()} />);

    expect(screen.getByTestId("contacts-detail-me-avatar")).toBeInTheDocument();
    expect(screen.getByTestId("contacts-detail-name")).toHaveTextContent("My addresses (Me)");
    expect(screen.getByText("contacts.addYourAddress")).toBeInTheDocument();
    expect(screen.getByText("contacts.detail.emptyState.meTitle")).toBeInTheDocument();
    expect(screen.getByText("contacts.detail.emptyState.meDescription")).toBeInTheDocument();
  });

  it("should render the Me avatar from the given url", () => {
    render(
      <ContactDetailView
        {...defaultProps}
        contact={mockMeContact()}
        meAvatarUrl="https://cdn.test/chosen.png"
      />,
    );

    expect(screen.getByTestId("contacts-detail-me-avatar")).toHaveAttribute(
      "src",
      "https://cdn.test/chosen.png",
    );
  });

  it("should render a custom Me display name with the Me suffix", () => {
    render(<ContactDetailView {...defaultProps} contact={mockMeContact({ name: "Maxime" })} />);

    expect(screen.getByTestId("contacts-detail-name")).toHaveTextContent("Maxime (Me)");
  });

  it("should render a saved contact empty state", () => {
    render(
      <ContactDetailView
        {...defaultProps}
        contact={mockContact({ id: "contact-benoit", name: "Benoit" })}
      />,
    );

    expect(screen.getByTestId("contacts-detail-avatar")).toBeInTheDocument();
    expect(screen.getByText("Benoit")).toBeInTheDocument();
    expect(screen.getByText("contacts.detail.emptyState.contactTitle")).toBeInTheDocument();
    expect(screen.getByText("contacts.detail.emptyState.contactDescription")).toBeInTheDocument();
  });

  it("should preserve the saved contact name truncation styles", () => {
    const name = "Z".repeat(CONTACT_NAME_MAX_LENGTH);

    render(
      <ContactDetailView
        {...defaultProps}
        contact={mockContact({ id: "contact-long-name", name })}
      />,
    );

    expect(screen.getByTestId("contacts-detail-name")).toHaveTextContent(name);
    expect(screen.getByTestId("contacts-detail-name")).toHaveClass(
      "min-w-0",
      "max-w-full",
      "truncate",
    );
  });

  it("should render populated address rows when provided", () => {
    const contact = mockContact({
      id: "contact-benoit",
      name: "Benoit",
      addresses: [mockContactAddress()],
    });
    const address = contact.addresses[0]!;
    const handleOpenAddressDetail = jest.fn();

    render(
      <ContactDetailView
        {...defaultProps}
        contact={contact}
        addressGroups={[
          {
            networkId: getCryptoCurrencyById("ethereum").id,
            networkName: getCryptoCurrencyById("ethereum").name,
            networkTicker: getCryptoCurrencyById("ethereum").ticker,
            rows: [
              {
                addressId: address.id,
                label: address.label,
                address: address.address,
                currencyId: address.currencyId,
                intent: createContactDetailAddressRowIntent(contact.id, address.id),
              },
            ],
          },
        ]}
        onOpenAddressDetail={handleOpenAddressDetail}
      />,
    );

    const addressList = screen.getByTestId("contacts-detail-address-list");
    expect(addressList).toBeVisible();
    expect(screen.getByTestId("contacts-detail-network-group-ethereum")).toBeVisible();
    const addressRow = screen.getByTestId(`contacts-detail-address-row-${address.id}`);
    expect(addressRow).toBeVisible();
    expect(addressRow).toHaveAttribute("data-address", address.address);
    expect(within(addressList).getByText("contacts.addressCount")).toBeVisible();
    expect(screen.queryByTestId("contacts-detail-empty-state")).not.toBeInTheDocument();

    fireEvent.click(addressRow);

    expect(handleOpenAddressDetail).toHaveBeenCalledWith({
      type: "open-address-detail",
      contactId: contact.id,
      addressId: address.id,
    });
  });

  it("should request adding an address when the action is pressed", () => {
    const handleAddAddress = jest.fn();
    render(
      <ContactDetailView
        {...defaultProps}
        contact={mockMeContact()}
        onAddAddress={handleAddAddress}
      />,
    );

    fireEvent.click(screen.getByTestId("contacts-detail-add-address"));

    expect(handleAddAddress).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("contacts-detail-add-address")).toHaveAttribute(
      "aria-label",
      "contacts.addYourAddress",
    );
  });

  it("should show the compact sticky bar when the header scrolls away and hide it when it returns", () => {
    const contact = mockContact({
      id: "contact-scroll",
      name: "Benoit",
      addresses: [mockContactAddress()],
    });
    const address = contact.addresses[0]!;

    render(
      <ContactDetailView
        {...defaultProps}
        contact={contact}
        addressGroups={[
          {
            networkId: getCryptoCurrencyById("ethereum").id,
            networkName: getCryptoCurrencyById("ethereum").name,
            networkTicker: getCryptoCurrencyById("ethereum").ticker,
            rows: [
              {
                addressId: address.id,
                label: address.label,
                address: address.address,
                currencyId: address.currencyId,
                intent: createContactDetailAddressRowIntent(contact.id, address.id),
              },
            ],
          },
        ]}
        onOpenAddressDetail={jest.fn()}
      />,
    );

    const stickyBar = screen.getByTestId("contacts-detail-sticky-bar");

    // Initially the sticky bar is hidden and the expanded header is visible in the scroll area.
    expect(stickyBar).toHaveAttribute("aria-hidden", "true");
    expect(
      within(screen.getByTestId("contacts-detail-address-list")).getByTestId(
        "contacts-detail-header",
      ),
    ).toHaveAttribute("data-state", "expanded");

    // Header scrolls out of view → sticky bar slides in.
    fireIntersection(false);
    expect(stickyBar).not.toHaveAttribute("aria-hidden");
    expect(within(stickyBar).getByTestId("contacts-detail-header")).toHaveAttribute(
      "data-state",
      "collapsed",
    );
    expect(within(stickyBar).getByTestId("contacts-detail-name")).toHaveClass(
      "heading-5-semi-bold",
    );
    expect(within(stickyBar).getByText("contacts.addressCount")).toHaveClass("body-2");
    expect(within(stickyBar).getByTestId("contacts-detail-add-address-icon")).toHaveAttribute(
      "aria-label",
      "contacts.addAddress",
    );

    // Header scrolls back into view → sticky bar hides.
    fireIntersection(true);
    expect(stickyBar).toHaveAttribute("aria-hidden", "true");
    expect(
      within(screen.getByTestId("contacts-detail-address-list")).getByTestId(
        "contacts-detail-name",
      ),
    ).toHaveClass("heading-3-semi-bold");
    expect(
      within(screen.getByTestId("contacts-detail-address-list")).queryByTestId(
        "contacts-detail-add-address-icon",
      ),
    ).not.toBeInTheDocument();
  });

  it("should reset the sticky bar and address list when changing contact", () => {
    const firstContact = mockContact({
      id: "contact-first",
      name: "Benoit",
      addresses: [mockContactAddress()],
    });
    const secondContact = mockContact({
      id: "contact-second",
      name: "David",
      addresses: [mockContactAddress()],
    });
    const createAddressGroups = (contact: typeof firstContact) => {
      const address = contact.addresses[0]!;
      return [
        {
          networkId: getCryptoCurrencyById("ethereum").id,
          networkName: getCryptoCurrencyById("ethereum").name,
          networkTicker: getCryptoCurrencyById("ethereum").ticker,
          rows: [
            {
              addressId: address.id,
              label: address.label,
              address: address.address,
              currencyId: address.currencyId,
              intent: createContactDetailAddressRowIntent(contact.id, address.id),
            },
          ],
        },
      ];
    };
    const { rerender } = render(
      <ContactDetailView
        {...defaultProps}
        contact={firstContact}
        addressGroups={createAddressGroups(firstContact)}
        onOpenAddressDetail={jest.fn()}
      />,
    );

    const firstAddressList = screen.getByTestId("contacts-detail-address-list");

    // Scroll past header on first contact so the sticky bar is visible.
    fireIntersection(false);
    expect(screen.getByTestId("contacts-detail-sticky-bar")).not.toHaveAttribute("aria-hidden");

    rerender(
      <ContactDetailView
        {...defaultProps}
        contact={secondContact}
        addressGroups={createAddressGroups(secondContact)}
        onOpenAddressDetail={jest.fn()}
      />,
    );

    // Sticky bar is instantly hidden on contact switch (no animation).
    expect(screen.getByTestId("contacts-detail-sticky-bar")).toHaveAttribute("aria-hidden", "true");
    // Address list was remounted for the new contact.
    expect(screen.getByTestId("contacts-detail-address-list")).not.toBe(firstAddressList);
  });

  it("should keep detail actions available after the header compacts", () => {
    const contact = mockContact({
      id: "contact-actions",
      name: "Benoit",
      addresses: [mockContactAddress()],
    });
    const address = contact.addresses[0]!;
    const onEdit = jest.fn();
    const onDelete = jest.fn();
    const onCompactAddAddress = jest.fn();

    render(
      <ContactDetailView
        {...defaultProps}
        contact={contact}
        onAddAddress={onCompactAddAddress}
        addressGroups={[
          {
            networkId: getCryptoCurrencyById("ethereum").id,
            networkName: getCryptoCurrencyById("ethereum").name,
            networkTicker: getCryptoCurrencyById("ethereum").ticker,
            rows: [
              {
                addressId: address.id,
                label: address.label,
                address: address.address,
                currencyId: address.currencyId,
                intent: createContactDetailAddressRowIntent(contact.id, address.id),
              },
            ],
          },
        ]}
        onOpenAddressDetail={jest.fn()}
        detailActions={{
          canDelete: true,
          onEdit,
          onDelete,
        }}
      />,
    );

    fireIntersection(false);

    const stickyBar = screen.getByTestId("contacts-detail-sticky-bar");
    fireEvent.click(within(stickyBar).getByTestId("contacts-detail-add-address"));
    fireEvent.click(within(stickyBar).getByTestId("contacts-detail-edit-action"));
    fireEvent.click(within(stickyBar).getByTestId("contacts-detail-delete-action"));

    expect(within(stickyBar).getByTestId("contacts-detail-edit-action")).toHaveAttribute(
      "aria-label",
      "contacts.detailActions.editContact",
    );
    expect(onCompactAddAddress).toHaveBeenCalledTimes(1);
    expect(onEdit).toHaveBeenCalledTimes(1);
    expect(onDelete).toHaveBeenCalledTimes(1);
  });

  it("should render the Ledger Wallet addresses entry for Me", () => {
    const handleOpenLedgerWalletAccounts = jest.fn();

    render(
      <ContactDetailView
        {...defaultProps}
        contact={mockMeContact()}
        ledgerWalletAccountsIntent={createContactDetailLedgerWalletAccountsIntent(mockMeContact())}
        onOpenLedgerWalletAccounts={handleOpenLedgerWalletAccounts}
      />,
    );

    expect(screen.getByTestId("contacts-detail-ledger-wallet-addresses")).toHaveTextContent(
      "contacts.detail.ledgerWalletAddresses",
    );

    fireEvent.click(screen.getByTestId("contacts-detail-ledger-wallet-addresses"));

    expect(handleOpenLedgerWalletAccounts).toHaveBeenCalledWith({
      type: "open-ledger-wallet-accounts",
    });
  });

  it("should keep the Ledger Wallet addresses entry full height and scroll the empty detail on small windows", () => {
    render(
      <ContactDetailView
        {...defaultProps}
        contact={mockMeContact()}
        ledgerWalletAccountsIntent={createContactDetailLedgerWalletAccountsIntent(mockMeContact())}
        onOpenLedgerWalletAccounts={() => undefined}
      />,
    );

    expect(screen.getByTestId("contacts-detail-screen")).toHaveClass(
      "overflow-y-auto",
      "scrollbar-custom",
    );
    expect(screen.getByTestId("contacts-detail-ledger-wallet-addresses")).toHaveClass("shrink-0");
  });

  it("should not render the Ledger Wallet addresses entry for saved contacts", () => {
    render(
      <ContactDetailView
        {...defaultProps}
        contact={mockContact({ id: "contact-benoit", name: "Benoit" })}
        ledgerWalletAccountsIntent={undefined}
        onOpenLedgerWalletAccounts={() => undefined}
      />,
    );

    expect(screen.queryByTestId("contacts-detail-ledger-wallet-addresses")).not.toBeInTheDocument();
  });
});
