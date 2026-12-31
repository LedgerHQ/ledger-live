import { readFile } from "fs/promises";
import BigNumber from "bignumber.js";
import type { Account } from "@ledgerhq/live-e2e-shared/enum/Account";
import { specs } from "@ledgerhq/live-e2e-shared/speculos";
import { INTERVAL, TIMEOUT } from "@ledgerhq/live-e2e-shared/timeouts";

const getUserdata = async (userdataFile: string) => {
  const jsonFile = await readFile(userdataFile, "utf-8");
  return JSON.parse(jsonFile);
};

/** An amount in the currency's smallest unit, with the magnitude of its main unit. */
export type SavedBalance = { amount: BigNumber; magnitude: number };

type SavedAccount = {
  data?: {
    id?: string;
    currencyId?: string;
    index?: number;
    spendableBalance?: string;
    freshAddress?: string;
  };
};

function findSavedAccount(userdata: { data?: { accounts?: unknown } }, account: Account) {
  const savedAccounts = userdata.data?.accounts;
  const accounts: SavedAccount[] = Array.isArray(savedAccounts) ? savedAccounts : [];
  return accounts.find(
    ({ data }) => data?.currencyId === account.currency.id && data?.index === account.index,
  );
}

export async function getSavedAccountId(userdataFile: string, account: Account): Promise<string> {
  const id = findSavedAccount(await getUserdata(userdataFile), account)?.data?.id;
  if (!id) throw new Error(`No ${account.accountName} saved in ${userdataFile}`);
  return id;
}

export async function getSavedAccountAddress(
  userdataFile: string,
  account: Account,
): Promise<string> {
  const address = findSavedAccount(await getUserdata(userdataFile), account)?.data?.freshAddress;
  if (!address) throw new Error(`No address saved for ${account.accountName} in ${userdataFile}`);
  return address;
}

export async function getSavedSpendableBalance(
  userdataFile: string,
  account: Account,
): Promise<SavedBalance> {
  const spendableBalance = findSavedAccount(await getUserdata(userdataFile), account)?.data
    ?.spendableBalance;
  const unit = specs[account.currency.speculosApp.name.replace(/ /g, "_")]?.currency?.units[0];
  if (!spendableBalance || !unit) {
    throw new Error(`No spendable balance saved for ${account.accountName} in ${userdataFile}`);
  }
  return { amount: new BigNumber(spendableBalance), magnitude: unit.magnitude };
}

export async function getUserdataUserId(userdataFile?: string): Promise<string> {
  if (!userdataFile) return "";
  const parsed: { data?: { identities?: { userId?: string }; user?: { id?: string } } } =
    await getUserdata(userdataFile);
  return parsed.data?.identities?.userId || parsed.data?.user?.id || "";
}

/** A fresh install has not seen the analytics opt-in screen, so Get started opens it. */
export const FRESH_INSTALL_SETTINGS = { shareAnalytics: false, hasSeenAnalyticsOptInPrompt: false };

export const NO_LAST_SEEN_DEVICE_SETTINGS = { lastSeenDevice: null };

const POLL_INTERVAL_MS = INTERVAL.tick;
const DEFAULT_TIMEOUT_MS = TIMEOUT.medium;

type WaitForAccountsPersistedOptions = {
  userdataFile: string;
  minCount: number;
  timeout: number;
};

type WaitForIdentitiesRegeneratedOptions = {
  userdataFile: string;
  previousUserId: string;
  timeout?: number;
};

type WaitForAccountRenamedOptions = {
  userdataFile: string;
  expectedName: string;
  accountIndex?: number;
  timeout?: number;
};

/**
 * Waits up to `timeout` for app.json to contain at least `minCount` accounts in data.accounts.
 * Polls every POLL_INTERVAL_MS. Use after add-account flow to assert db middleware persisted.
 * Returns the number of accounts found.
 */
export async function waitForAccountsPersisted(
  options: WaitForAccountsPersistedOptions,
): Promise<number> {
  const { userdataFile, minCount, timeout } = options;
  const deadline = Date.now() + timeout;
  let lastError: Error | null = null;
  while (Date.now() < deadline) {
    try {
      const parsed = (await getUserdata(userdataFile)) as { data?: { accounts?: unknown[] } };
      const accounts = parsed?.data?.accounts;
      if (Array.isArray(accounts) && accounts.length >= minCount) {
        return accounts.length;
      }
    } catch (e) {
      lastError = e instanceof Error ? e : new Error(String(e));
    }
    await new Promise(r => setTimeout(r, POLL_INTERVAL_MS));
  }
  throw new Error(
    `app.json did not contain at least ${minCount} account(s) within ${timeout}ms. ${lastError ? lastError.message : ""}`,
  );
}

/**
 * Waits up to `timeoutMs` for app.json to contain a data.identities object (userId, datadogId, deviceIds).
 * Does not assert the userId value — use the returned object and assert in the test to get a fast failure
 * if the id is wrong instead of a timeout.
 */
export async function waitForIdentitiesInAppJson(
  userdataFile: string,
  timeoutMs: number = DEFAULT_TIMEOUT_MS,
): Promise<{ userId: string; datadogId: string; deviceIds: string[] }> {
  const deadline = Date.now() + timeoutMs;
  let lastError: Error | null = null;
  while (Date.now() < deadline) {
    try {
      const parsed = (await getUserdata(userdataFile)) as {
        data?: { identities?: { userId?: string; datadogId?: string; deviceIds?: string[] } };
      };
      const identities = parsed?.data?.identities;
      if (
        identities &&
        typeof identities.userId === "string" &&
        identities.userId.length > 0 &&
        typeof identities.datadogId === "string" &&
        identities.datadogId.length > 0 &&
        Array.isArray(identities.deviceIds)
      ) {
        return {
          userId: identities.userId,
          datadogId: identities.datadogId,
          deviceIds: identities.deviceIds,
        };
      }
    } catch (e) {
      lastError = e instanceof Error ? e : new Error(String(e));
    }
    await new Promise(r => setTimeout(r, POLL_INTERVAL_MS));
  }
  throw new Error(
    `data.identities not present in app.json within ${timeoutMs}ms. ${lastError ? lastError.message : ""}`,
  );
}

/**
 * Waits up to `timeout` for app.json to contain a data.identities.userId that differs from
 * `previousUserId` — i.e. regenerated by the Reset App reboot. Transient absence or partial writes
 * during the reset are tolerated; unexpected filesystem errors are rethrown so they fail fast.
 */
export async function waitForIdentitiesRegenerated(
  options: WaitForIdentitiesRegeneratedOptions,
): Promise<string> {
  const { userdataFile, previousUserId, timeout = TIMEOUT.xxlarge } = options;
  const deadline = Date.now() + timeout;
  let lastUserId: string | undefined;
  while (Date.now() < deadline) {
    try {
      const parsed: { data?: { identities?: { userId?: string } } } =
        await getUserdata(userdataFile);
      lastUserId = parsed?.data?.identities?.userId;
      if (
        typeof lastUserId === "string" &&
        lastUserId.length > 0 &&
        lastUserId !== previousUserId
      ) {
        return lastUserId;
      }
    } catch (e) {
      // app.json is briefly absent or half-written while hardReset() and the reboot rewrite it
      const code = e instanceof Error && "code" in e ? e.code : undefined;
      if (code !== "ENOENT" && !(e instanceof SyntaxError)) throw e;
    }
    await new Promise(r => setTimeout(r, POLL_INTERVAL_MS));
  }
  throw new Error(
    `app.json identities.userId was not regenerated (still "${lastUserId ?? "absent"}") within ${timeout}ms.`,
  );
}

/**
 * Waits up to `timeout` for the account name to be persisted in the userdata file.
 * Polls every POLL_INTERVAL_MS. Use after rename-account flow to assert db middleware persisted.
 */
export async function waitForAccountRenamed(options: WaitForAccountRenamedOptions): Promise<void> {
  const { userdataFile, expectedName, accountIndex = 0, timeout = DEFAULT_TIMEOUT_MS } = options;
  const deadline = Date.now() + timeout;
  let lastValue: string | undefined;
  let lastError: Error | null = null;
  while (Date.now() < deadline) {
    try {
      const userData = await getUserdata(userdataFile);
      const accountNames = userData?.data?.wallet?.accountsData?.accountNames;
      lastValue = accountNames?.[accountIndex]?.[1];
      if (lastValue === expectedName) {
        return;
      }
    } catch (e) {
      lastError = e instanceof Error ? e : new Error(String(e));
    }
    await new Promise(r => setTimeout(r, POLL_INTERVAL_MS));
  }
  throw new Error(
    `Account name was not renamed to "${expectedName}" within ${timeout}ms. Last value: "${lastValue}". ${lastError ? lastError.message : ""}`,
  );
}
