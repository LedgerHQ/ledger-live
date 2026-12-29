import { Account, AccountLike, AnyMessage, WalletApiAccountId } from "@ledgerhq/types-live";
import { getWalletAccount } from "@ledgerhq/coin-bitcoin/getWalletAccount";
import { getAccountIdFromWalletAccountId } from "../converters";
import { isAccount } from "../../account/index";
import { prepareMessageToSign } from "../../hw/signMessage/index";
import { WalletAPIContext } from "./context";
import { withLiveAppContext } from "../blindSigningContext";

const stripMasterPrefix = (path: string) => (path.startsWith("m/") ? path.slice(2) : path);

function getMessageSignPath(account: Account, path: string): string | undefined {
  const addressPath = stripMasterPrefix(path);
  if (account.currency.family !== "bitcoin") {
    if (addressPath !== stripMasterPrefix(account.freshAddressPath)) {
      throw new Error("path must be the account's own path for non-bitcoin accounts");
    }
    return undefined;
  }
  const { path: rootPath, index: accountIndex } = getWalletAccount(account).params;
  const accountPath = `${rootPath}/${accountIndex}'/`;
  const addressPart = addressPath.slice(accountPath.length);
  if (
    !addressPath.startsWith(accountPath) ||
    !/^[01]\/\d+$/.test(addressPart) ||
    Number(addressPart.slice(2)) >= 0x80000000
  ) {
    throw new Error("path does not belong to the account");
  }
  return addressPath;
}

export async function signMessageLogic(
  { manifest, accounts, tracking }: WalletAPIContext,
  walletAccountId: WalletApiAccountId,
  message: string,
  uiNavigation: (account: AccountLike, message: AnyMessage) => Promise<Buffer>,
  path?: string,
): Promise<Buffer> {
  return withLiveAppContext(manifest, async () => {
    tracking.signMessageRequested(manifest);

    const accountId = getAccountIdFromWalletAccountId(walletAccountId);
    if (!accountId) {
      tracking.signMessageFail(manifest);
      throw new Error(`accountId ${walletAccountId} unknown`);
    }

    const account = accounts.find(account => account.id === accountId);
    if (account === undefined) {
      tracking.signMessageFail(manifest);
      throw new Error("account not found");
    }

    let formattedMessage: AnyMessage;
    try {
      if (isAccount(account)) {
        formattedMessage = await prepareMessageToSign(
          account,
          message,
          path === undefined ? undefined : getMessageSignPath(account, path),
        );
      } else {
        throw new Error("account provided should be the main one");
      }
    } catch (error) {
      tracking.signMessageFail(manifest);
      throw error;
    }

    return uiNavigation(account, formattedMessage);
  });
}
