import { AccountType } from "@ledgerhq/live-e2e-shared/enum/Account";
import { isNewReceiveFlowEnabled, isNewReceiveFlowPreset } from "@e2e/utils/featureFlagUtils";

type ExpectReceiveAddressOptions = {
  account: AccountType;
  /** The address the receive screen must show. */
  address?: string;
};

/** What every receive leaves on screen: the new screen shows the address at once, the legacy one after the verify choice. */
export async function expectReceiveAddress(options: ExpectReceiveAddressOptions) {
  const { account, address } = options;
  if (isNewReceiveFlowEnabled()) {
    await app.receive.expectAddressShown();
    if (address) await app.receive.expectAddress(address);
    return;
  }
  await app.receive.doNotVerifyAddress();
  await app.receive.expectReceivePageIsDisplayed({
    tickerName: account.currency.ticker,
    accountName: account.accountName,
  });
  if (address) await app.receive.verifyAddress(address);
}

export async function closeReceive(options?: { onlyIfVisible: boolean }) {
  if (isNewReceiveFlowEnabled()) {
    await app.receive.closeAddressScreen(options);
    return;
  }
  await app.common.closePage(options);
}

/** The Xray cases of the new receive flow, attached only to a run that uses it: the legacy run keeps its own. */
export const newReceiveTmsLinks = (...tmsLinks: string[]) =>
  isNewReceiveFlowPreset() ? tmsLinks : [];
