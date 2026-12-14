import "../../../src/live-common-set-supported-currencies";
import test from "../../fixtures/common";
import { expect, type ElectronApplication, type Page } from "@playwright/test";
import { Addresses } from "@ledgerhq/live-e2e-shared/enum/Addresses";
import { DiscoverPage } from "../../page/discover.page";
import { Layout } from "../../component/layout.component";
import { Drawer } from "../../component/drawer.component";
import { Modal } from "../../component/modal.component";
import { DeviceAction } from "../../models/DeviceAction";
import { LiveAppWebview } from "../../models/LiveAppWebview";
import { version as LLD_VERSION } from "../../../package.json";
import { expectedCurrencyList, mockedAccountList } from "tests/fixtures/wallet-api";
import { listSupportedCurrencies } from "@ledgerhq/live-common/currencies/index";

const methods = [
  "currency.list",
  "account.list",
  "account.request",
  "account.receive",
  "message.sign",
  "storage.get",
  "storage.set",
  "bitcoin.signPsbt",
  "transaction.sign",
  "transaction.signRaw",
  "transaction.signAndBroadcast",
  "device.transport",
  "device.select",
  "device.open",
  "device.exchange",
  "device.close",
  "bitcoin.getAddress",
  "bitcoin.getAddresses",
  "bitcoin.getPublicKey",
  "account.getMaxSpendable",
  "account.getPublicKey",
  "bitcoin.getXPub",
  "exchange.start",
  "exchange.complete",
  "account.list",
  "currency.list",
  "wallet.capabilities",
  "wallet.info",
  "wallet.userId",
];

test.use({
  userdata: "1AccountBTC1AccountETH1AccountARB1AccountSOL",
  featureFlags: {
    lldModularDrawer: {
      enabled: false,
      params: {
        add_account: false,
        earn_flow: false,
        live_app: false,
        receive_flow: false,
        send_flow: false,
        enableModularization: false,
      },
    },
  },
});

let testServerIsRunning = false;

test.beforeAll(async () => {
  // Check that dummy app in tests/dummy-live-app has been started successfully
  testServerIsRunning = await LiveAppWebview.startLiveApp("dummy-wallet-app/dist", {
    name: "Dummy Wallet API Live App",
    id: "dummy-live-app",
    apiVersion: "2.0.0",
    content: {
      shortDescription: {
        en: "App to test the Wallet API",
      },
      description: {
        en: "App to test the Wallet API with Playwright",
      },
    },
    permissions: [...methods, "custom.deeplink.open"],
  });

  if (!testServerIsRunning) {
    console.warn("Stopping Buy/Sell test setup");
    return;
  }
});

test.afterAll(async () => {
  if (testServerIsRunning) {
    await LiveAppWebview.stopLiveApp();
  }
});

async function openWalletApiTestApp(page: Page, electronApp: ElectronApplication) {
  const discoverPage = new DiscoverPage(page);
  const liveAppWebview = new LiveAppWebview(page, electronApp);
  const drawer = new Drawer(page);
  const modal = new Modal(page);
  const layout = new Layout(page);
  const deviceAction = new DeviceAction(page);

  // Reset the webview after each method check to ensure a clean state
  async function resetWebview() {
    await liveAppWebview.clearStates();
  }

  await test.step("open live-app", async () => {
    await layout.goToDiscover();
    await discoverPage.openTestApp();
    await drawer.continue();
    await drawer.waitForDrawerToDisappear();
    await liveAppWebview.waitUntilReady();
  });

  return { discoverPage, drawer, liveAppWebview, modal, deviceAction, resetWebview };
}

test("Wallet API methods: solana and xrp signing @smoke", async ({ page, electronApp }) => {
  if (!testServerIsRunning) {
    console.warn("Test server not running - Cancelling Wallet API E2E test");
    return;
  }

  const { liveAppWebview, modal, deviceAction, resetWebview } = await openWalletApiTestApp(
    page,
    electronApp,
  );

  await test.step("transaction.sign solana", async () => {
    const recipient = "63M7kPJvLsG46jbR2ZriEU8xwPqkMNKNoBBQ46pobbvo";
    const amount = "1000000"; // 0.001 SOL in lamports
    const blockhash = "EEbZs6DmDyDjucyYbo3LwVJU7pQYuVopYcYTSEZXskW3";

    await liveAppWebview.setAccountId("2fa370fd-2210-5487-b9c9-bc36971ebc72");
    await liveAppWebview.setRecipient(recipient);
    await liveAppWebview.setAmount(amount);
    await liveAppWebview.transactionSignSolana();

    await modal.waitForModalToAppear();

    // Step Recipient
    await expect(page.getByText(recipient)).toBeVisible();
    await modal.continueToSignTransaction();

    // Step Device
    await deviceAction.silentSign();

    await modal.waitForModalToDisappear();

    const res = await liveAppWebview.getResOutput();
    expect(res).toMatchObject({
      message: {
        header: {
          numReadonlySignerAccounts: 0,
          numReadonlyNonSignerAccounts: 2,
          numSignerAccounts: 1,
        },
        staticAccounts: [
          "4iWtrn54zi89sHQv6xHyYwDsrPJvqcSKRJGBLrbErCsx",
          "63M7kPJvLsG46jbR2ZriEU8xwPqkMNKNoBBQ46pobbvo",
          "ComputeBudget111111111111111111111111111111",
          "11111111111111111111111111111111",
        ],
        lifetimeToken: blockhash,
        instructions: [
          { programAddressIndex: 2, data: { "0": 2, "1": 74, "2": 1, "3": 0, "4": 0 } },
          // SetComputeUnitPrice at the 10,000 µL/CU floor.
          {
            programAddressIndex: 2,
            data: { "0": 3, "1": 16, "2": 39, "3": 0, "4": 0, "5": 0, "6": 0, "7": 0, "8": 0 },
          },
          {
            programAddressIndex: 3,
            accountIndices: [0, 1],
            data: {
              "0": 2,
              "1": 0,
              "2": 0,
              "3": 0,
              "4": 64,
              "5": 66,
              "6": 15,
              "7": 0,
              "8": 0,
              "9": 0,
              "10": 0,
              "11": 0,
            },
          },
        ],
      },
    });

    await resetWebview();
  });

  await test.step("transaction.sign raw solana simple", async () => {
    const rawTx =
      "AQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAEDNzWs4isgmR+LEHY8ZcgBBLMnC4ckD1iuhSa2/Y+69I91oyGFaAZ/9w4srgx9KoqiHtPM6Vur7h4D6XVoSgrEhAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAALt5JNk+MAN8BXYrlkxMEL1C/sM3+ZFYwZw4eofBOKp4BAgIAAQwCAAAAgJaYAAAAAAA=";

    await liveAppWebview.setAccountId("2fa370fd-2210-5487-b9c9-bc36971ebc72");
    await liveAppWebview.setData(rawTx);
    await liveAppWebview.transactionSignRawSolana();

    await modal.waitForModalToAppear();

    // Step Recipient
    await modal.continueToSignTransaction();

    // Step Device
    await deviceAction.silentSign();

    await modal.waitForModalToDisappear();

    const res = await liveAppWebview.getResOutput();
    expect(res).toMatchObject({
      message: {
        header: {
          numSignerAccounts: 1,
          numReadonlySignerAccounts: 0,
          numReadonlyNonSignerAccounts: 1,
        },
        staticAccounts: [
          "4iWtrn54zi89sHQv6xHyYwDsrPJvqcSKRJGBLrbErCsx",
          "8vCyX7oB6Pc3pbWMGYYZF5pbSnAdQ7Gyr32JqxqCy8ZR",
          "11111111111111111111111111111111",
        ],
        // NOTE: we currently re-set the recentBlockhash to the latest value from our solana node
        instructions: [
          {
            programAddressIndex: 2,
            accountIndices: [0, 1],
            data: {
              "0": 2,
              "1": 0,
              "2": 0,
              "3": 0,
              "4": 128,
              "5": 150,
              "6": 152,
              "7": 0,
              "8": 0,
              "9": 0,
              "10": 0,
              "11": 0,
            },
          },
        ],
      },
    });

    await resetWebview();
  });

  await test.step("transaction.sign raw solana simple versioned tx", async () => {
    const rawTx =
      "AQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACAAQABAzc1rOIrIJkfixB2PGXIAQSzJwuHJA9YroUmtv2PuvSPdaMhhWgGf/cOLK4MfSqKoh7TzOlbq+4eA+l1aEoKxIQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABfLzKkOix18SH7aJB0ftIw4FuVJdpsGNCeSOTPzs9KKAQICAAEMAgAAAICWmAAAAAAAAA==";

    await liveAppWebview.setAccountId("2fa370fd-2210-5487-b9c9-bc36971ebc72");
    await liveAppWebview.setData(rawTx);
    await liveAppWebview.transactionSignRawSolana();

    await modal.waitForModalToAppear();

    // Step Recipient
    await modal.continueToSignTransaction();

    // Step Device
    await deviceAction.silentSign();

    await modal.waitForModalToDisappear();

    const res = await liveAppWebview.getResOutput();
    expect(res).toMatchObject({
      message: {
        header: {
          numSignerAccounts: 1,
          numReadonlySignerAccounts: 0,
          numReadonlyNonSignerAccounts: 1,
        },
        staticAccounts: [
          "4iWtrn54zi89sHQv6xHyYwDsrPJvqcSKRJGBLrbErCsx",
          "8vCyX7oB6Pc3pbWMGYYZF5pbSnAdQ7Gyr32JqxqCy8ZR",
          "11111111111111111111111111111111",
        ],
        // NOTE: we currently re-set the recentBlockhash to the latest value from our solana node
        instructions: [
          {
            programAddressIndex: 2,
            accountIndices: [0, 1],
            data: {
              "0": 2,
              "1": 0,
              "2": 0,
              "3": 0,
              "4": 128,
              "5": 150,
              "6": 152,
              "7": 0,
              "8": 0,
              "9": 0,
              "10": 0,
              "11": 0,
            },
          },
        ],
      },
    });

    await resetWebview();
  });

  await test.step("transaction.sign raw solana multisig versioned tx", async () => {
    const blockhash = "GtiLLS9wZC7w8Q5TW6i3ZQ8kd9aXkngXbap8qJzXUPKX";

    const rawTx =
      "AgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACYJqHZfZRxtuUJeg4l1YjUVqlQ9t2jhojg/oNRITacG8dZ+YepBAubDzS4G6FiXZgLu2/Amh+sfv8jtGgjqFIIAgAHDjc1rOIrIJkfixB2PGXIAQSzJwuHJA9YroUmtv2PuvSPP+8OPBqVxmRDx/Y75aPMpYwLwXOcvyV/U0x7nko+EO0SBFGvLZ0NYneO32pug1iWWcHAu3j2ZtDx1LCKrAYFoiSCOgVw4vJ15CezszuME15jz9Dg/Bi25syF3OAtN5lhbEv97TDG68Oluwjq10I/k9yP1JbVfNOF4vOLIAq5nZCJB31VpbsTMHY+t2f1XsB3tBoNB1994dc/uso8Y9VUcQLsVE9HDck59M2MuvGmoFz06Gte/oDTVSycPUq+bb8nAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACMlyWPTiSJ8bs9ECkUjg2DC1oTmdr/EIQEjnvY2+n4WQMGRm/lIRcy/+ytunLDm+e8jOW7xfcSayxDmzpAAAAAC0PMCi3T8KLzvCS5ybFyitIXec9h5Iog+RBxXKqC+3oG3fbh12Whk9nL4UbO63msHLSF7V9bN5E6jPWFfv8AqQcowx/Lp2T6I5NWJlk9KDhksV8W/Y4smwWoasmtC9eGB1KXA+nRSCQN7RPXU1jOZSh4bUHdu8NydguyoXRQ/33sHqkza0G2zsD3DxIUPVABI7l4d6+kz6Cj9qnT58WDQgYHAQEMCAAAAAAAAAAAAAAACQAFAkANAwAJAAkDmDoAAAAAAAAHAgAFDAIAAADoAwAAAAAAAAgGAAIDCgcLAQENCgwGAwIABAELBw0JDBiCewAAAAAA";

    await liveAppWebview.setAccountId("2fa370fd-2210-5487-b9c9-bc36971ebc72");
    await liveAppWebview.setData(rawTx);
    await liveAppWebview.transactionSignRawSolana();

    await modal.waitForModalToAppear();

    // Step Recipient
    await modal.continueToSignTransaction();

    // Step Device
    await deviceAction.silentSign();

    await modal.waitForModalToDisappear();

    const res = await liveAppWebview.getResOutput();
    expect(res).toMatchObject({
      signatures: {
        "4iWtrn54zi89sHQv6xHyYwDsrPJvqcSKRJGBLrbErCsx": expect.any(Object),
        "5Ja7CmkRRjQtMxjSnpF6GKLBG2KiBmsgV1xvVXXPEVdn": Object.fromEntries(
          Buffer.from(rawTx, "base64").subarray(65, 129).entries(),
        ),
      },
      message: {
        header: {
          numSignerAccounts: 2,
          numReadonlySignerAccounts: 0,
          numReadonlyNonSignerAccounts: 7,
        },
        staticAccounts: [
          "4iWtrn54zi89sHQv6xHyYwDsrPJvqcSKRJGBLrbErCsx",
          "5Ja7CmkRRjQtMxjSnpF6GKLBG2KiBmsgV1xvVXXPEVdn",
          "2DLABmvMykmpqxv2q5r1jKFrugYiZS7MrAkGSF8tNkD7",
          "3TWrKA5NxqWGP9dZyZcdHgaz9mscAhrh4acLvCMd376Q",
          "8HkErvuw8PSCHqbsEwc15KASfEyJjsxrjMA5HoNjcfVh",
          "ADuUkR4vqLUMWXxW9gh6D6L8pMSawimctcNZ5pGwDcEt",
          "CQpvXgoaaawDCLh8FwMZEwQqnPakRUZ5BnzhjnEBPJv",
          "11111111111111111111111111111111",
          "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL",
          "ComputeBudget111111111111111111111111111111",
          "kySo1nETpsZE2NWe5vj2C64mPSciH1SppmHb4XieQ7B",
          "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
          "UwuSgAq4zByffCGCrWH87DsjfsewYjuqHfJEpzw1Jq3",
          "Vau1t6sLNxnzB7ZDsef8TLbPLfyZMYXH8WTNqUdm9g8",
        ],
        lifetimeToken: blockhash,
        instructions: [
          {
            programAddressIndex: 7,
            accountIndices: [1],
            data: {
              "0": 8,
              "1": 0,
              "2": 0,
              "3": 0,
              "4": 0,
              "5": 0,
              "6": 0,
              "7": 0,
              "8": 0,
              "9": 0,
              "10": 0,
              "11": 0,
            },
          },
          { programAddressIndex: 9, data: { "0": 2, "1": 64, "2": 13, "3": 3, "4": 0 } },
          {
            programAddressIndex: 9,
            data: { "0": 3, "1": 152, "2": 58, "3": 0, "4": 0, "5": 0, "6": 0, "7": 0, "8": 0 },
          },
          {
            programAddressIndex: 7,
            accountIndices: [0, 5],
            data: {
              "0": 2,
              "1": 0,
              "2": 0,
              "3": 0,
              "4": 232,
              "5": 3,
              "6": 0,
              "7": 0,
              "8": 0,
              "9": 0,
              "10": 0,
              "11": 0,
            },
          },
          { programAddressIndex: 8, accountIndices: [0, 2, 3, 10, 7, 11], data: { "0": 1 } },
          {
            programAddressIndex: 13,
            accountIndices: [12, 6, 3, 2, 0, 4, 1, 11, 7, 13],
            data: { "0": 12, "1": 24, "2": 130, "3": 123, "4": 0, "5": 0, "6": 0, "7": 0, "8": 0 },
          },
        ],
      },
    });

    await resetWebview();
  });

  await test.step("transaction.sign raw solana jup", async () => {
    const rawTx =
      "AQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACAAQADCjc1rOIrIJkfixB2PGXIAQSzJwuHJA9YroUmtv2PuvSPJGEHQWQLekD/dvAcpnMP2/tG3aYY5eJPwCIdQraAPCxEmBJ9MMUfrE0XakyEUZnEtlYyXwSxgHdGjzuUfCe5YlRv0RZO0KA6xpP2ZTy3gPYYekA+GRdTZ9xkFdPoP6mN+PTko52VL0CIM2xtl0WkvNslD6Wawxr7yd9HYllN4Lz1QisC8APtk6AnjCKZmDRfJdI4LPZhcTyQg0m67HXuHf5nhgvgw+u73a6p2g72pShJs/a3e0XIG/SmJess9cE+AwZGb+UhFzL/7K26csOb57yM5bvF9xJrLEObOkAAAAAEedVb8jHAbu50xW7OaBUH/bGy3qP0jlECsc2iVrwTjwbd9uHXZaGT2cvhRs7reawctIXtX1s3kTqM9YV+/wCpFroxe4U6J5YhwTYIw4Hl0OWWmFfNquad1njJfzq2aU8FBwAFAvWoBAAHAAkDk/ECAAAAAAAIBQUAHQkYCZPxe2T0hK52/Qg/CRsAAwoLBRodCAgZCCEbCgsMDg0PICIfJwkmGxopCgQTEhARJCUjJwkeKhcqFRQECx0pFiobCQkoKgYCAQgcLMEgmzNB1pyBAAMAAAA5XQADTwcAAiZkAgOAhB4AAAAAADGJsAAAAAAAMgAACQMFAAABCQQpv5UHKk+/BN9xdZPnOLzMIScoFcJHGoDZ+fVVsNSEJQIpGAcTACgDAhcVWX05K6qoNBpFvohhQGiBxG4ZEV+GAgS6FrxyNTh9k9oEYAYFZQQDCQIBfcDHFwIcy2bnEz7RejJmfNDT1qvRg9d3bphgF42pbGoEePR08gXxb3l187d006g+ZmeaKFPjpBstjVj8egEUslf/CvI0AyqNtu4dBOPkyscDzsbL";

    await liveAppWebview.setAccountId("2fa370fd-2210-5487-b9c9-bc36971ebc72");
    await liveAppWebview.setData(rawTx);
    await liveAppWebview.transactionSignRawSolana();

    await modal.waitForModalToAppear();

    // Step Recipient
    await modal.continueToSignTransaction();

    // Step Device
    await deviceAction.silentSign();

    await modal.waitForModalToDisappear();

    const res = await liveAppWebview.getResOutput();
    expect(res).toMatchObject({
      message: {
        header: {
          numSignerAccounts: 1,
          numReadonlySignerAccounts: 0,
          numReadonlyNonSignerAccounts: 3,
        },
        staticAccounts: [
          "4iWtrn54zi89sHQv6xHyYwDsrPJvqcSKRJGBLrbErCsx",
          "3T1VPbkDEMTHBUEsPgGFeC5JDcGmPYLo8hMz2zuMQs1D",
          "5cmDadKuL5FqJd8gAor15yyML93jWMZE2JFYSeJU4RoF",
          "6gc8zvoV4yD5xQufHewkr4mP2ouMGoRVmWCBKAmrroCY",
          "HkphEpUqnFBxBuCPEq5j1HA9L8EwmsmRT6UcFKziptM1",
          "HWPQWMdTqoPVRZpUULkRMJTbjks21BRiCmvtSFBfrQon",
          "J867VvEyqCiwYXJgRLL9VZcjuGr6oNBgWwbN97LjT6RB",
          "ComputeBudget111111111111111111111111111111",
          "JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4",
          "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA",
        ],
        // NOTE: we currently re-set the recentBlockhash to the latest value from our solana node
        instructions: [
          { programAddressIndex: 7, data: { "0": 2, "1": 245, "2": 168, "3": 4, "4": 0 } },
          {
            programAddressIndex: 7,
            data: { "0": 3, "1": 147, "2": 241, "3": 2, "4": 0, "5": 0, "6": 0, "7": 0, "8": 0 },
          },
          {
            programAddressIndex: 8,
            accountIndices: [5, 0, 29, 9, 24],
            data: {
              "0": 147,
              "1": 241,
              "2": 123,
              "3": 100,
              "4": 244,
              "5": 132,
              "6": 174,
              "7": 118,
              "8": 253,
            },
          },
          {
            programAddressIndex: 8,
            accountIndices: [
              9, 27, 0, 3, 10, 11, 5, 26, 29, 8, 8, 25, 8, 33, 27, 10, 11, 12, 14, 13, 15, 32, 34,
              31, 39, 9, 38, 27, 26, 41, 10, 4, 19, 18, 16, 17, 36, 37, 35, 39, 9, 30, 42, 23, 42,
              21, 20, 4, 11, 29, 41, 22, 42, 27, 9, 9, 40, 42, 6, 2, 1, 8, 28,
            ],
            data: {
              "0": 193,
              "1": 32,
              "2": 155,
              "3": 51,
              "4": 65,
              "5": 214,
              "6": 156,
              "7": 129,
              "8": 0,
              "9": 3,
              "10": 0,
              "11": 0,
              "12": 0,
              "13": 57,
              "14": 93,
              "15": 0,
              "16": 3,
              "17": 79,
              "18": 7,
              "19": 0,
              "20": 2,
              "21": 38,
              "22": 100,
              "23": 2,
              "24": 3,
              "25": 128,
              "26": 132,
              "27": 30,
              "28": 0,
              "29": 0,
              "30": 0,
              "31": 0,
              "32": 0,
              "33": 49,
              "34": 137,
              "35": 176,
              "36": 0,
              "37": 0,
              "38": 0,
              "39": 0,
              "40": 0,
              "41": 50,
              "42": 0,
              "43": 0,
            },
          },
          { programAddressIndex: 9, accountIndices: [5, 0, 0], data: { "0": 9 } },
        ],
        addressTableLookups: [
          {
            lookupTableAddress: "3oy9ojnsDzqmMNi87Gs7Hn5v3MPVqnWjG9k8BmzKR7yW",
            writableIndexes: [41, 24],
            readonlyIndexes: [19, 0, 40, 3, 2, 23, 21],
          },
          {
            lookupTableAddress: "72L2vpvB2EntpASsx4rG5UhrvC1k4eJX1amRPuVpNX53",
            writableIndexes: [96, 6, 5, 101],
            readonlyIndexes: [3, 9, 2, 1],
          },
          {
            lookupTableAddress: "9TtTSHEvN9HfXQC1VxyqjmuQFAr6JbNJn3nPEv5oVvx1",
            writableIndexes: [120, 244, 116, 242],
            readonlyIndexes: [241, 111, 121, 117, 243],
          },
          {
            lookupTableAddress: "DM8vzXD2dwSoUQXFNcFnhH1QS2hz9AsKV2XpEbZYTDG8",
            writableIndexes: [227, 228, 202, 199],
            readonlyIndexes: [206, 198, 203],
          },
        ],
      },
    });

    await resetWebview();
  });

  await test.step("transaction.signRaw xrp", async () => {
    const rawTx =
      "12000022800000002400000002201B0077BE23614000000000989680684000000000000064732102F89EAEC7667B30F33D0687BBA86C3FE2A08CCA40A9186C5BDE2DAA6FA97A37D8D474463044022070C6E721D336797021A471757637E52C84D59096E37D6443ABF9C6464F37AA0C02207861D7FC5A68816017F54394B5F8D8ECEC33CEACC7F89929E7D6D2270286176A811450184ACDE08D7AB336301FBA85314C7776C6D0347F8314DF1C2708A3B92EBC42071CCBDE708722078BCE50";

    await liveAppWebview.setAccountId("426a054c-7938-52bb-830a-4e620782038f");
    await liveAppWebview.setData(rawTx);
    await liveAppWebview.transactionSignRaw();

    await modal.waitForModalToAppear();

    // Step Summary
    await expect(page.getByText("XRP 1")).toBeVisible();
    await modal.continueToSignTransaction();

    // Step Device
    await deviceAction.silentSign();

    await modal.waitForModalToDisappear();

    const res = await liveAppWebview.getResOutput();
    expect(res).toMatchObject({
      signedTransactionHex: "",
    });

    await resetWebview();
  });

  await test.step("transaction.sign should block sanctioned address", async () => {
    const recipient = Addresses.SANCTIONED_ETHEREUM; // Sanctioned address
    const amount = "500000000000000"; // 0.0005 ETH in wei

    await page.route("**/all_sanctioned_addresses_without_ticker.json", route =>
      route.fulfill({
        headers: { teststatus: "mocked" },
        status: 200,
        body: JSON.stringify({
          bannedAddresses: [Addresses.SANCTIONED_ETHEREUM],
        }),
      }),
    );

    await liveAppWebview.setAccountId("a758d3a7-e057-5fcc-8b6e-23169bc4d577");
    await liveAppWebview.setRecipient(recipient);
    await liveAppWebview.setAmount(amount);
    await liveAppWebview.transactionSign();

    await modal.waitForModalToAppear();
    await expect(page.getByText(/keeping you safe/i)).toBeVisible();
    await modal.continueIsDisabled();
    await modal.close();
    await modal.waitForModalToDisappear();

    await page.unroute("**/all_sanctioned_addresses_without_ticker.json");
    await resetWebview();
  });
});

test("Wallet API methods: transaction.sign @smoke", async ({ page, electronApp }) => {
  if (!testServerIsRunning) {
    console.warn("Test server not running - Cancelling Wallet API E2E test");
    return;
  }

  const { liveAppWebview, modal, deviceAction, resetWebview } = await openWalletApiTestApp(
    page,
    electronApp,
  );

  await test.step("transaction.sign", async () => {
    const recipient = "0x046615F0862392BC5E6FB43C92AAD73DE158D235";
    const amount = "500000000000000"; // 0.0005 ETH in wei
    const data = "TestDataForEthereumTransaction";

    await liveAppWebview.setAccountId("e86e3bc1-49e1-53fd-a329-96ba6f1b06d3");
    await liveAppWebview.setRecipient(recipient);
    await liveAppWebview.setAmount(amount);
    await liveAppWebview.setData(data);
    await liveAppWebview.transactionSign();

    await modal.waitForModalToAppear();

    // Step Fees
    await expect(page.getByText(/learn more about fees/i)).toBeVisible();
    await modal.continueToSignTransaction();

    // Step Recipient
    await expect(page.getByText(recipient)).toBeVisible();
    await modal.continueToSignTransaction();

    // Step Device
    await deviceAction.silentSign();

    await modal.waitForModalToDisappear();

    const res = await liveAppWebview.getResOutput();
    expect(res).toBe("empty response");

    await resetWebview();
  });
});

test("Wallet API methods: transaction.signAndBroadcast @smoke", async ({ page, electronApp }) => {
  if (!testServerIsRunning) {
    console.warn("Test server not running - Cancelling Wallet API E2E test");
    return;
  }

  const { liveAppWebview, modal, deviceAction, resetWebview } = await openWalletApiTestApp(
    page,
    electronApp,
  );

  await test.step("transaction.signAndBroadcast", async () => {
    const recipient = "0x046615F0862392BC5E6FB43C92AAD73DE158D235";
    const amount = "750000000000000"; // 0.00075 ETH in wei
    const data = "SignAndBroadcastTestData";

    await liveAppWebview.setAccountId("e86e3bc1-49e1-53fd-a329-96ba6f1b06d3");
    await liveAppWebview.setRecipient(recipient);
    await liveAppWebview.setAmount(amount);
    await liveAppWebview.setData(data);
    await liveAppWebview.transactionSignAndBroadcast();

    await modal.waitForModalToAppear();

    // Step Fees
    await expect(page.getByText(/learn more about fees/i)).toBeVisible();
    await modal.continueToSignTransaction();

    // Step Recipient
    await expect(page.getByText(recipient)).toBeVisible();
    await modal.continueToSignTransaction();

    // Step Device
    await deviceAction.silentSign();

    await modal.waitForModalToDisappear();

    await expect(page.getByText("Transaction sent!")).toBeVisible();

    // Display transaction drawer
    await page.getByRole("button", { name: "View details" }).click();
    const drawer = page.getByTestId("drawer-content");
    await expect(drawer).toBeVisible();
    await expect(drawer.getByText("View in explorer")).toBeVisible();
    await expect(drawer.getByText("Confirmed")).toBeVisible();

    const res = await liveAppWebview.getResOutput();
    expect(res).toBe("93036A2539D5DEEECE463E04A7D43C4BAFA60F6118EF295D35D175A514002FB4");

    await resetWebview();
  });
});

test("Wallet API methods: accounts, currencies and wallet @smoke", async ({
  page,
  electronApp,
}) => {
  if (!testServerIsRunning) {
    console.warn("Test server not running - Cancelling Wallet API E2E test");
    return;
  }

  const { discoverPage, drawer, liveAppWebview, modal, deviceAction, resetWebview } =
    await openWalletApiTestApp(page, electronApp);

  await test.step("account.request", async () => {
    await liveAppWebview.setCurrencyIds([
      "bitcoin",
      "ethereum",
      "ethereum/erc20/usd_tether__erc20_",
    ]);

    await liveAppWebview.accountRequest();

    await drawer.waitForAssetAccountSelectorVisible();
    await expect(drawer.selectAssetTitle).toBeVisible();

    await drawer.selectCurrency("tether usd");
    await expect(drawer.selectAccountTitle).toBeVisible();

    // Test name and balance for tokens
    await expect(drawer.getAccountButton("Ethereum 3")).toContainText("71.8174 USDT");
    await drawer.back();
    await drawer.waitForAccountTitleToDisappear();
    await expect(drawer.selectAssetTitle).toBeVisible();

    await drawer.selectCurrency("bitcoin");
    await expect(drawer.selectAccountTitle).toBeVisible();
    await drawer.selectAccount("Bitcoin 1 (legacy)");

    await drawer.waitForDrawerToDisappear();

    const res = await liveAppWebview.getResOutput();
    expect(res).toMatchObject({
      id: "2d23ca2a-069e-579f-b13d-05bc706c7583",
      address: "1xeyL26EKAAR3pStd7wEveajk4MQcrYezeJ",
      balance: "35688397",
      blockHeight: expect.any(Number),
      currency: "bitcoin",
      name: "Bitcoin 1 (legacy)",
      spendableBalance: "35688397",
    });

    await resetWebview();
  });

  await test.step("account.receive", async () => {
    await liveAppWebview.setAccountId("2d23ca2a-069e-579f-b13d-05bc706c7583");

    await liveAppWebview.accountReceive();

    await modal.waitForModalToAppear();
    await deviceAction.openApp();
    await deviceAction.complete();
    await modal.waitForModalToDisappear();

    const res = await liveAppWebview.getResOutput();
    expect(res).toBe("1xeyL26EKAAR3pStd7wEveajk4MQcrYezeJ");

    await resetWebview();
  });

  await test.step("account.list", async () => {
    await liveAppWebview.accountList();

    const res = await liveAppWebview.getResOutput();
    expect(res).toHaveLength(mockedAccountList.length);
    expect(res).toEqual(
      expect.arrayContaining(mockedAccountList.map(account => expect.objectContaining(account))),
    );

    await resetWebview();
  });

  await test.step("bitcoin.getXPub", async () => {
    await liveAppWebview.setAccountId("3463fc5b-deb9-5b19-a27e-4554624f2090");
    await liveAppWebview.bitcoinGetXPub();

    const res = await liveAppWebview.getResOutput();
    expect(res).toBe("D2C2B76D346B6EA64EB4F8C6E9995F81C39E0A2449CA1B3D87AF9D720ABD35C2");

    await resetWebview();
  });

  await test.step("currency.list", async () => {
    await liveAppWebview.setCurrencyIds([
      "bitcoin",
      "ethereum",
      "ethereum/erc20/usd_tether__erc20_",
      "arbitrum/erc20/arbitrum",
    ]);

    await liveAppWebview.currencyList();

    const res = await liveAppWebview.getResOutput();
    expect(res).toMatchObject([
      {
        type: "CryptoCurrency",
        id: "bitcoin",
        ticker: "BTC",
        name: "Bitcoin",
        family: "bitcoin",
        color: "#ffae35",
        decimals: 8,
      },
      {
        type: "CryptoCurrency",
        id: "ethereum",
        ticker: "ETH",
        name: "Ethereum",
        family: "ethereum",
        color: "#0ebdcd",
        decimals: 18,
      },
      {
        type: "TokenCurrency",
        standard: "ERC20",
        id: "ethereum/erc20/usd_tether__erc20_",
        ticker: "USDT",
        contract: expect.stringMatching(/^0xdAC17F958D2ee523a2206206994597C13D831ec7$/i),
        name: "Tether USD",
        parent: "ethereum",
        color: "#0ebdcd",
        decimals: 6,
        categories: expect.arrayContaining(["stablecoins"]),
      },
      {
        type: "TokenCurrency",
        standard: "ERC20",
        id: "arbitrum/erc20/arbitrum",
        ticker: "ARB",
        contract: expect.stringMatching(/^0x912CE59144191C1204E64559FE8253a0e49E6548$/i),
        name: "Arbitrum",
        parent: "arbitrum",
        color: "#28a0f0",
        decimals: 18,
        categories: expect.any(Array),
      },
    ]);

    await resetWebview();
  });

  await test.step("currency.list should stay stable for CryptoCurrency", async () => {
    await liveAppWebview.setCurrencyIds(listSupportedCurrencies().map(c => c.id));
    await liveAppWebview.currencyList();

    const res = await liveAppWebview.getResOutput();
    expect(res).toMatchObject(expectedCurrencyList);

    await resetWebview();
  });

  await test.step("storage", async () => {
    await liveAppWebview.storage();

    const res = await liveAppWebview.getResOutput();
    expect(res).toBe("test-value");

    await resetWebview();
  });

  await test.step("wallet.capabilities", async () => {
    await liveAppWebview.walletCapabilities();

    const res = await liveAppWebview.getResOutput();
    expect(res).toEqual(methods);

    await resetWebview();
  });

  await test.step("wallet.userId", async () => {
    await liveAppWebview.walletUserId();

    const res = await liveAppWebview.getResOutput();
    expect(res).toBe("08cf3393-c5eb-4ea7-92de-0deea22e3971");

    await resetWebview();
  });

  await test.step("wallet.info", async () => {
    await liveAppWebview.walletInfo();

    const res = await liveAppWebview.getResOutput();
    expect(res).toMatchObject({
      tracking: true,
      wallet: { name: "ledger-live-desktop", version: LLD_VERSION },
    });

    await resetWebview();
  });

  await test.step("custom.deeplink.open", async () => {
    await liveAppWebview.customDeeplinkOpen("ledgerlive://discover");
    await discoverPage.waitForDiscoverVisible();
  });
});
