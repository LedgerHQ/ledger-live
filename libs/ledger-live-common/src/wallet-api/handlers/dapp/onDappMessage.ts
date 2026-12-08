import type { Account, AccountLike } from "@ledgerhq/types-live";
import { errors, rejectedError } from "./errors";
import { dappHandlerRegistry } from "./registry";
import type { DappHandlerRegistry, DappMessageContext, DappMessageDeps, MessageId } from "./types";

function isParentAccountPresent(
  account: AccountLike,
  parentAccount?: Account,
): parentAccount is Account {
  if (account.type === "TokenAccount") {
    return !!parentAccount;
  }

  return true;
}

function getMessageId(data: unknown): MessageId | undefined {
  if (typeof data !== "object" || data === null || !("id" in data)) {
    return undefined;
  }
  const { id } = data as { id: unknown };
  if (typeof id === "string" || typeof id === "number" || id === null) {
    return id;
  }
  return undefined;
}

export async function onDappMessage(
  deps: DappMessageDeps,
  data: unknown,
  registry: DappHandlerRegistry = dappHandlerRegistry,
): Promise<void> {
  const { manifest, currentAccount, currentParentAccount, postMessage } = deps;
  const provider = manifest.dapp?.provider;
  const handler = provider ? registry[provider] : undefined;

  if (!handler) {
    console.error("Unsupported dApp provider: ", provider, data);
    postMessage(
      JSON.stringify({
        id: getMessageId(data),
        jsonrpc: "2.0",
        error: rejectedError(
          errors.UnsupportedMethod,
          `Unsupported dApp provider: ${provider ?? "none"}`,
        ),
      }),
    );
    return;
  }

  if (!currentAccount) {
    console.error("No account selected: ", data);
    postMessage(
      JSON.stringify({
        id: getMessageId(data),
        jsonrpc: "2.0",
        error: rejectedError(errors.InternalError, "No account selected"),
      }),
    );
    return;
  }

  if (!isParentAccountPresent(currentAccount, currentParentAccount)) {
    console.error("No parent account found for the currentAccount: ", currentAccount, data);
    postMessage(
      JSON.stringify({
        id: getMessageId(data),
        jsonrpc: "2.0",
        error: rejectedError(errors.InternalError, "No parent account found"),
      }),
    );
    return;
  }

  const signerAccount = currentAccount.type === "Account" ? currentAccount : currentParentAccount;

  const context: DappMessageContext = {
    manifest,
    accounts: deps.accounts,
    currentAccount,
    signerAccount,
    currentNetwork: deps.currentNetwork,
    postMessage,
    tracking: deps.tracking,
    uiHook: deps.uiHook,
    setCurrentAccount: deps.setCurrentAccount,
    setCurrentAccountHist: deps.setCurrentAccountHist,
    mevProtected: deps.mevProtected,
    referrer: deps.referrer,
    session: deps.session,
    wsRef: deps.wsRef,
  };

  await handler(context, data);
}
