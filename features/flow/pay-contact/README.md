# @features/flow-pay-contact

> [!CAUTION]
> **Status: UNSTABLE** — In active development; API may change.

Pay-tab contacts. Web is a table of saved contacts; native is a horizontal strip with a leading
Pay tile. Both include the `me` contact when it is present in the store.

Mount `Contacts` under a Redux `Provider` with `contactsSlice`, and the `featureFlags` and `avatar`
reducers: its view model reads the avatar the user chose. `PaySuccess` needs that provider with the
`featureFlags` and `avatar` reducers too, even without a contact recipient. Desktop adapter:
`usePayTabContacts`.

Copy lives with the feature: the container view models resolve their own strings through
[`@shared/i18n`](../../../shared/i18n), so the host only injects behavior (callbacks, add-contact
wiring, `renderAddresses`). Keys read from the host app's **default** namespace (`app` on Desktop,
`common` on Mobile):

| Key | Rendered as |
| --- | --- |
| `payTab.contacts.title` | Section title |
| `payTab.contacts.pay` | Native leading Pay tile |
| `payTab.contacts.empty.{info,addContact}` | Web empty state |
| `payTab.contacts.table.{name,addresses,transactions,transactionCount}` | Web table headers + count |
| `payTab.contacts.actions.{pay,more,viewTransactions}` | Web row actions |
| `payTab.contacts.addressPicker.{title,addAddress}` | Address picker (web dialog, native sheet) |

Both apps must carry these keys at the same path until translation keys are colocated per feature
(a follow-up of [LIVE-36540](https://ledgerhq.atlassian.net/browse/LIVE-36540)). Add-contact dialog
copy is resolved inside `@features/flow-contacts-add-contact`.

## `.` entry

Universal pay flow pieces shared by both apps:

```tsx
import {
  ContactAddressPicker,
  PaySuccess,
  useContactAddressPickerViewModel,
  type ContactAddressPickerProps,
  type PaySuccessProps,
} from "@features/flow-pay-contact";
```

`PaySuccess` uses one props contract on both platforms. The summary block (amount, estimated time,
From) renders only when `fromAccountName` is set. `canViewTransaction` defaults to true; set it to
`false` to hide the View transaction action.

## `./web`

Desktop Pay tab table:

```tsx
import { Contacts, type ContactsProps } from "@features/flow-pay-contact/web";

<Contacts
  addContact={{ contactCreation, onRequestAddContact, onSaveSuccess, callbacks }}
  renderAddresses={addresses => <PayContactAddresses addresses={addresses} />}
  onContactPress={openNewPayment}
  onViewContact={openContactDetail}
  onViewTransactions={openContactHistory}
  operations={operations}
/>;
```

`renderAddresses` is app-owned (e.g. `IconStack`). Optional `operations` (incoming + outgoing
`ContactOperation`s) fill the transaction count and order rows by last sent-to. Clicking a row (or
its Telegram button) calls `onContactPress(contact)`. The row overflow (`...`) menu exposes
**View contact** → `onViewContact(contact)` and **View transactions** → `onViewTransactions(contact)`;
each item is shown only when its handler is provided.

## Contact address picker

`ContactAddressPicker` is a Lumen dialog on web and a `QueuedBottomSheet` on native. It opens after
a contact is pressed so the user can pick which address to pay. `useContactAddressPickerViewModel`
builds the presentation groups (addresses segmented by network with asset-aware icons and truncated
display), owns visibility and the selected contact, and resolves its own copy through
`@shared/i18n`. The host injects behavior only — no labels. Grouping, icon resolution and
truncation are shared from [`@features/flow-contacts-detail`](../flow-contacts-detail). Selecting
an address closes the picker via the view model.

```tsx
import { ContactAddressPicker, useContactAddressPickerViewModel } from "@features/flow-pay-contact";

const { open, close, contactAddressPicker } = useContactAddressPickerViewModel({
  onSelectAddress: address => startPayment(address),
  onAddNewAddress,
});

<Contacts {...contacts} onContactPress={open} />;
<ContactAddressPicker {...contactAddressPicker} />;
```

`onSelectAddress` receives the full `ContactAddress` (currency + recipient). `onAddNewAddress` is
optional and receives the open `contact`; wire it to the contact's add-address flow. Call `close`
from the host when you need to dismiss the picker without a selection.

## `./native`

Mobile Pay tab strip:

```tsx
import { Contacts, type ContactsNativeProps } from "@features/flow-pay-contact/native";

<Contacts onPay={openSend} onSeeAll={openContactsList} onContactPress={open} />;
<ContactAddressPicker {...contactAddressPicker} />;
```

Caps at 8 contacts. `onSeeAll` opens the full list when there are more. `onContactPress` opens the
address picker.

Tests wrap the component in `I18nTestProvider` from `@shared/i18n/testing`.
