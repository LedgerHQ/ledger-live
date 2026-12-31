import pages from "@e2e-mobile/pages/pages";
import type { AccountType } from "@ledgerhq/live-e2e-shared/enum/Account";

type ExpectReceiveAddressOptions = {
  account: AccountType;
  /** The address the receive screen must show. */
  address: string | undefined;
};

/** What every receive leaves on screen: the new screen shows the address at once, the legacy one after the verify choice. */
export async function expectReceiveAddress(options: ExpectReceiveAddressOptions) {
  const { account, address } = options;
  if (!address) throw new Error(`${account.accountName} has no address to check`);
  const mainAccount = account.parentAccount ?? account;
  if (pages.receive.usesNewFlow(mainAccount.currency.id)) {
    await pages.receive.expectAddressShown();
    await pages.receive.expectAddress(address);
    return;
  }
  await pages.receive.doNotVerifyAddress();
  await pages.receive.expectReceivePageIsDisplayed({
    tickerName: account.currency.ticker,
    accountName: account.accountName,
  });
  await pages.receive.expectAddressIsCorrect(address);
}

/** Closes whichever receive screen is open, so cleanup does not depend on the flow a test reached. */
export async function closeReceive() {
  await pages.receive.closeAddressScreen({ onlyIfVisible: true });
  await pages.receive.doNotVerifyAddress({ onlyIfVisible: true });
  await pages.receive.closePage({ onlyIfVisible: true });
}

/** The Xray cases of the new receive flow, attached only when the currency uses it: the legacy run keeps its own. */
export const newReceiveTmsLinks = (currencyId: string, ...tmsLinks: string[]) =>
  pages.receive.usesNewFlow(currencyId) ? tmsLinks : [];
