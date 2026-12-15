import type { Application } from "tests/page";
import type { Account } from "@ledgerhq/live-e2e-shared/enum/Account";
import { getSavedAccountAddress } from "tests/utils/userdata";

type VerifyAddressOnNewReceiveFlowOptions = {
  account: Account;
  userdataFile: string;
};

export async function verifyAddressOnNewReceiveFlow(
  app: Application,
  options: VerifyAddressOnNewReceiveFlowOptions,
) {
  const { account, userdataFile } = options;
  // A token receives on its parent account's address.
  const receiveAddress = await getSavedAccountAddress(
    userdataFile,
    account.parentAccount ?? account,
  );
  await app.receiveAddress.expectAddressShown(receiveAddress);
  await app.receiveAddress.clickVerify();
  await app.speculos.expectValidAddressDevice(account, receiveAddress);
  await app.receiveAddress.expectAddressSecurelyDisplayed();
}
