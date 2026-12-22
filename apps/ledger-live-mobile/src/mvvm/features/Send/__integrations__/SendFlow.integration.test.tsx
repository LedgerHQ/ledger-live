import * as React from "react";
import { Platform, Text } from "react-native";
import { KEYBOARD_HEIGHT, keyboardLiftAround, mockKeyboardEvents } from "@tests/keyboard";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { setEnv } from "@shared/env";
import BigNumber from "bignumber.js";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { mockContact, mockContactAddress, mockMeContact } from "@domain/entity-contact/schema.mock";
import { getAccountBridge } from "@ledgerhq/live-common/bridge/index";
import { SEND_ADDRESS_FORMAT_OPTIONS } from "@ledgerhq/live-common/flows/send/utils";
import { formatAddress } from "@ledgerhq/live-common/utils/addressUtils";
import { RampCatalogProvider } from "@ledgerhq/live-common/platform/providers/RampCatalogProvider/index";
import rampCatalogApi from "@ledgerhq/live-common/platform/providers/RampCatalogProvider/api/index";
import {
  act,
  fireEvent,
  renderWithReactQuery,
  screen,
  withFlagOverrides,
} from "@tests/test-renderer";
import type { Account } from "@ledgerhq/types-live";
import type { State } from "~/reducers/types";
import type {
  AmountFooterRowProps,
  CustomSendFlow,
} from "~/screens/SendFunds/utils/customSendFlow";
import { SendFlowOrchestrator } from "../SendFlowOrchestrator";
import { SEND_FLOW_CONFIG } from "../constants";
import { RecipientScreen } from "../screens/Recipient";
import { AmountScreen } from "../screens/Amount";
import { CustomFeesScreen } from "../screens/CustomFees";
import { CoinControlScreen } from "../screens/CoinControl";
import { SignatureScreen } from "../screens/Signature";
import { ConfirmationScreen } from "../screens/Confirmation";
import { PaySuccessScreen } from "../screens/PaySuccess";
import {
  SEND_FLOW_SOURCE,
  SEND_FLOW_STEP,
  type SendFlowStep,
  type SendFlowInitParams,
} from "@ledgerhq/live-common/flows/send/types";
import type { StepRegistry } from "@ledgerhq/live-common/flows/wizard/types";

const stellarCurrency = getCryptoCurrencyById("stellar");
const ethereumCurrency = getCryptoCurrencyById("ethereum");
const bitcoinCurrency = getCryptoCurrencyById("bitcoin");
const accountStellar = genAccount("send-stellar-account", { currency: stellarCurrency });
const accountEthereum = genAccount("send-ethereum-account", { currency: ethereumCurrency });
const accountBitcoin = genAccount("send-bitcoin-account", { currency: bitcoinCurrency });

const recipientEthereum = genAccount("recipient-ethereum", { currency: ethereumCurrency });
const recipientBitcoin = genAccount("recipient-bitcoin", { currency: bitcoinCurrency });

const VALID_STELLAR_RECIPIENT = "GAUFLBKWAXBQGM5IXXYU33VVNHIB6UPBC3TF3GFPLKIWTOSI5AYU75TF";
const OTHER_VALID_STELLAR_RECIPIENT = "GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN";
const VALID_ETHEREUM_RECIPIENT = recipientEthereum.freshAddress;
const VALID_BITCOIN_RECIPIENT = recipientBitcoin.freshAddress;
const MEMO_VALUE = "test-memo";

const stepRegistry: StepRegistry<SendFlowStep> = {
  [SEND_FLOW_STEP.RECIPIENT]: RecipientScreen,
  [SEND_FLOW_STEP.RECENT_HISTORY]: () => null,
  [SEND_FLOW_STEP.AMOUNT]: AmountScreen,
  [SEND_FLOW_STEP.CUSTOM_FEES]: CustomFeesScreen,
  [SEND_FLOW_STEP.COIN_CONTROL]: CoinControlScreen,
  [SEND_FLOW_STEP.SIGNATURE]: SignatureScreen,
  [SEND_FLOW_STEP.CONFIRMATION]: ConfirmationScreen,
  [SEND_FLOW_STEP.PAY_SUCCESS]: PaySuccessScreen,
};

const HostStack = createNativeStackNavigator();

type DriveOpts = Readonly<{
  recipient: string;
  memo?: string;
}>;

type RenderForAccountOptions = Readonly<{
  contactsEnabled?: boolean;
  contacts?: State["contacts"]["contacts"];
}>;

let mockEvmSendFlow: CustomSendFlow | null = null;

jest.mock("~/screens/SendFunds/utils/customSendFlow", () => {
  const actual = jest.requireActual<typeof import("~/screens/SendFunds/utils/customSendFlow")>(
    "~/screens/SendFunds/utils/customSendFlow",
  );

  return {
    ...actual,
    getCustomSendFlow: (family: string) => {
      return family === "evm" && mockEvmSendFlow
        ? mockEvmSendFlow
        : actual.getCustomSendFlow(family);
    },
  };
});

function TestAmountFooterRow({ account, transaction }: AmountFooterRowProps) {
  return <Text testID="family-footer-row">{`${account.id} ${transaction.amount.toFixed()}`}</Text>;
}

jest.mock("LLM/features/Contacts/hooks/useContactsAddressValidationAdapter", () => ({
  useContactsAddressValidationAdapter: () => ({
    validateAddress: async ({ address }: { address: string }) => ({
      status: "valid",
      resolvedAddress: address,
      isDomain: false,
    }),
  }),
}));

jest.mock("@shared/ui-queued-bottom-sheet", () => {
  const actual = jest.requireActual("@shared/ui-queued-bottom-sheet");
  const React = jest.requireActual<typeof import("react")>("react");
  const { QueuedBottomSheet } = actual;

  function MockQueuedBottomSheet({
    isRequestingToBeOpened,
    isForcingToBeOpened,
    onOpened,
    ...props
  }: import("@shared/ui-queued-bottom-sheet").QueuedBottomSheetProps) {
    const shouldOpen = !!(isRequestingToBeOpened || isForcingToBeOpened);
    React.useEffect(() => {
      if (shouldOpen) {
        onOpened?.();
      }
    }, [onOpened, shouldOpen]);
    return (
      <QueuedBottomSheet
        isRequestingToBeOpened={isRequestingToBeOpened}
        isForcingToBeOpened={isForcingToBeOpened}
        onOpened={onOpened}
        {...props}
      />
    );
  }

  return {
    ...actual,
    QueuedBottomSheet: MockQueuedBottomSheet,
  };
});

jest.mock("LLM/components/DeviceIntentExecutor", () => {
  const actual = jest.requireActual("LLM/components/DeviceIntentExecutor");
  const ReactModule = jest.requireActual("react");
  const { View } = jest.requireActual("react-native");
  return {
    ...actual,
    DeviceIntentExecutor: () =>
      ReactModule.createElement(View, { testID: "device-intent-executor" }),
  };
});

const mockSafeAreaInsets = { top: 0, right: 0, bottom: 0, left: 0 };

jest.mock("react-native-safe-area-context", () => ({
  ...jest.requireActual("react-native-safe-area-context"),
  useSafeAreaInsets: () => mockSafeAreaInsets,
}));

jest.mock("expo-keep-awake", () => ({
  activateKeepAwakeAsync: jest.fn().mockResolvedValue(undefined),
  deactivateKeepAwake: jest.fn(),
  useKeepAwake: jest.fn(),
}));

async function flushTimers(): Promise<void> {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(600);
  });
}

describe("Send flow integration tests", () => {
  beforeAll(() => {
    setEnv("MOCK", "1");
  });

  afterAll(() => {
    setEnv("MOCK", "");
  });

  function SendPage({ initParams }: { initParams: SendFlowInitParams }) {
    return (
      <HostStack.Navigator screenOptions={{ headerShown: false }}>
        <HostStack.Screen name="SendHost">
          {() => (
            <SendFlowOrchestrator
              initParams={initParams}
              onClose={() => {}}
              stepRegistry={stepRegistry}
              flowConfig={SEND_FLOW_CONFIG}
            />
          )}
        </HostStack.Screen>
      </HostStack.Navigator>
    );
  }

  function renderForAccount(
    account: Account,
    initParams: Omit<SendFlowInitParams, "account"> = {},
    options: RenderForAccountOptions = {},
  ) {
    const withAccount = (state: State): State => ({
      ...state,
      accounts: { ...state.accounts, active: [account] },
      contacts: options.contacts ? { contacts: options.contacts } : state.contacts,
    });

    // Insufficient funds offers Get funds only for a currency the Buy catalog lists. Under MOCK the
    // provider loads the catalog from its bundled mock data.
    return renderWithReactQuery(
      <RampCatalogProvider updateFrequency={999999}>
        <SendPage initParams={{ account, ...initParams }} />
      </RampCatalogProvider>,
      {
        overrideInitialState: options.contactsEnabled
          ? withFlagOverrides(
              {
                lwmContacts: {
                  enabled: true,
                  params: { newBadge: false, eligibleAddressFamilies: ["evm"] },
                },
              },
              withAccount,
            )
          : withAccount,
      },
    );
  }

  async function driveToAmount(
    user: ReturnType<typeof renderForAccount>["user"],
    opts: DriveOpts,
  ): Promise<void> {
    // EVM enables ENS resolution so the placeholder is "Enter address or ENS";
    // every other family uses "Enter address".
    const recipientInput = await screen.findByPlaceholderText(/^Enter address( or ENS)?$/);
    await user.paste(recipientInput, opts.recipient);
    await flushTimers();
    if (opts.memo !== undefined) {
      const memoInput = await screen.findByTestId("send-memo-input");
      await user.paste(memoInput, opts.memo);
    }
    await user.press(await screen.findByText(/^Send to /));
    await screen.findByText("Review");
  }

  describe("with the keyboard open", () => {
    afterEach(() => {
      jest.restoreAllMocks();
      mockSafeAreaInsets.bottom = 0;
    });

    it("lifts the whole recipient step above the Android keyboard", async () => {
      jest.replaceProperty(Platform, "OS", "android");
      const showKeyboard = mockKeyboardEvents();
      renderForAccount(accountEthereum);

      const keyboardLift = await keyboardLiftAround(
        await screen.findByPlaceholderText(/^Enter address( or ENS)?$/),
        showKeyboard,
      );

      expect(keyboardLift).toBe(KEYBOARD_HEIGHT);
    });

    it("lifts the recipient step above the keyboard on a screen that starts below the status bar", async () => {
      const homeIndicatorInset = 34;
      jest.replaceProperty(Platform, "OS", "android");
      mockSafeAreaInsets.bottom = homeIndicatorInset;
      const showKeyboard = mockKeyboardEvents();
      renderForAccount(accountEthereum);

      const keyboardLift = await keyboardLiftAround(
        await screen.findByPlaceholderText(/^Enter address( or ENS)?$/),
        showKeyboard,
        { windowTop: 100 },
      );

      expect(keyboardLift).toBe(KEYBOARD_HEIGHT - homeIndicatorInset);
    });
  });

  it("should prefill and validate the recipient from the initial parameters", async () => {
    const { user } = renderForAccount(accountEthereum, {
      recipient: VALID_ETHEREUM_RECIPIENT,
    });

    expect(await screen.findByDisplayValue(VALID_ETHEREUM_RECIPIENT)).toBeOnTheScreen();

    await flushTimers();
    await user.press(await screen.findByText(/^Send to /));

    expect(await screen.findByText("Review")).toBeOnTheScreen();
  });

  it("should open recipient from amount without stacking a second amount", async () => {
    const benoit = mockContact({
      id: "contact-benoit",
      name: "Benoit",
      addresses: [
        mockContactAddress({
          id: "address-benoit-eth",
          currencyId: "ethereum",
          label: "Ethereum",
          address: VALID_ETHEREUM_RECIPIENT,
        }),
        mockContactAddress({
          id: "address-benoit-coinbase",
          currencyId: "ethereum",
          label: "Ethereum Coinbase",
          address: "0x1234567890123456789012345678901234567890",
        }),
      ],
    });
    const { user } = renderForAccount(
      accountEthereum,
      { recipient: VALID_ETHEREUM_RECIPIENT, skipRecipientStep: true },
      { contactsEnabled: true, contacts: [mockMeContact(), benoit] },
    );

    expect(await screen.findByLabelText("Edit recipient")).toBeVisible();
    expect(screen.getByText("Benoit")).toBeVisible();

    await user.press(screen.getByLabelText("Edit recipient"));

    expect(await screen.findByDisplayValue("Benoit")).toBeVisible();

    await user.press(await screen.findByTestId("contacts-compact-row-contact-benoit"));
    expect(await screen.findByText("Select Benoit's address")).toBeVisible();
    await user.press(screen.getByLabelText(`Ethereum, ${VALID_ETHEREUM_RECIPIENT}`));

    expect(await screen.findByLabelText("Edit recipient")).toBeVisible();
    expect(screen.queryByLabelText("Back")).not.toBeVisible();
    expect(screen.queryByPlaceholderText("Enter address, ENS or contact")).not.toBeVisible();
  });

  it("should pop back to the recipient under amount instead of stacking another recipient", async () => {
    const { user } = renderForAccount(accountEthereum);

    await driveToAmount(user, { recipient: VALID_ETHEREUM_RECIPIENT });

    expect(await screen.findByLabelText("Edit recipient")).toBeVisible();
    expect(screen.getByLabelText("Back")).toBeVisible();

    await user.press(screen.getByLabelText("Edit recipient"));

    expect(await screen.findByDisplayValue(VALID_ETHEREUM_RECIPIENT)).toBeVisible();
    expect(screen.getByTestId("recipient-input")).toBeVisible();
    expect(screen.queryByLabelText("Edit recipient")).not.toBeOnTheScreen();
    expect(screen.queryByLabelText("Back")).not.toBeOnTheScreen();
  });

  it("should show a truncated address on amount when the recipient is not a contact", async () => {
    const { user } = renderForAccount(
      accountEthereum,
      { recipient: VALID_ETHEREUM_RECIPIENT, skipRecipientStep: true },
      { contactsEnabled: true },
    );

    expect(await screen.findByLabelText("Edit recipient")).toBeVisible();
    expect(
      screen.getByDisplayValue(
        formatAddress(VALID_ETHEREUM_RECIPIENT, SEND_ADDRESS_FORMAT_OPTIONS),
      ),
    ).toBeVisible();
    expect(screen.queryByText("Benoit")).not.toBeOnTheScreen();

    await user.press(screen.getByLabelText("Edit recipient"));

    expect(await screen.findByDisplayValue(VALID_ETHEREUM_RECIPIENT)).toBeVisible();
  });

  it("should show a truncated address on amount when contacts are off", async () => {
    const benoit = mockContact({
      id: "contact-benoit",
      name: "Benoit",
      addresses: [
        mockContactAddress({
          id: "address-benoit-eth",
          currencyId: "ethereum",
          label: "Ethereum",
          address: VALID_ETHEREUM_RECIPIENT,
        }),
      ],
    });
    renderForAccount(
      accountEthereum,
      { recipient: VALID_ETHEREUM_RECIPIENT, skipRecipientStep: true },
      { contactsEnabled: false, contacts: [mockMeContact(), benoit] },
    );

    expect(await screen.findByLabelText("Edit recipient")).toBeVisible();
    expect(
      screen.getByDisplayValue(
        formatAddress(VALID_ETHEREUM_RECIPIENT, SEND_ADDRESS_FORMAT_OPTIONS),
      ),
    ).toBeVisible();
    expect(screen.queryByText("Benoit")).not.toBeOnTheScreen();
  });

  it("should keep add contact enabled when the network supports the address book", async () => {
    const { user } = renderForAccount(accountEthereum, {}, { contactsEnabled: true });

    await user.paste(
      await screen.findByPlaceholderText("Enter address, ENS or contact"),
      VALID_ETHEREUM_RECIPIENT,
    );
    await flushTimers();

    expect(await screen.findByRole("button", { name: "Add contact" })).toBeEnabled();
  });

  it("should add a new contact from the recipient card and return to recipient after review", async () => {
    const { user } = renderForAccount(accountEthereum, {}, { contactsEnabled: true });

    await user.paste(
      await screen.findByPlaceholderText("Enter address, ENS or contact"),
      VALID_ETHEREUM_RECIPIENT,
    );
    await flushTimers();
    await user.press(await screen.findByRole("button", { name: "Add contact" }));
    await user.press(await screen.findByTestId("send-add-contact-new"));

    const nameInput = await screen.findByTestId("contacts-add-contact-name-input");
    await user.type(nameInput, "Benoit");
    await user.press(await screen.findByTestId("contacts-add-contact-save"));
    await flushTimers();

    expect(await screen.findByText("Name address")).toBeVisible();
    expect(await screen.findByTestId("contacts-add-address-name-input")).toBeVisible();
    await user.press(await screen.findByTestId("contacts-add-address-name-continue"));

    expect(await screen.findByText("Review address")).toBeVisible();
    expect(await screen.findByTestId("contacts-add-address-review-continue")).toBeVisible();
    await user.press(await screen.findByTestId("contacts-add-address-review-continue"));
    await flushTimers();

    expect(await screen.findByPlaceholderText("Enter address, ENS or contact")).toBeVisible();
    expect(await screen.findByText("Benoit")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Add contact" })).toBeNull();
    expect(screen.queryByTestId("contacts-add-address-review")).toBeNull();
    expect(screen.queryByTestId("contacts-add-contact-name-input")).toBeNull();
  });

  it("should add the recipient to an existing contact and return to recipient after review", async () => {
    const ada = mockContact({
      id: "contact-ada",
      name: "Ada",
      addresses: [],
    });
    const { user } = renderForAccount(
      accountEthereum,
      {},
      { contactsEnabled: true, contacts: [mockMeContact(), ada] },
    );

    await user.paste(
      await screen.findByPlaceholderText("Enter address, ENS or contact"),
      VALID_ETHEREUM_RECIPIENT,
    );
    await flushTimers();
    await user.press(await screen.findByRole("button", { name: "Add contact" }));
    await user.press(await screen.findByTestId("send-add-contact-existing"));

    expect(await screen.findByTestId("send-add-to-existing-contact-step")).toBeVisible();
    expect(await screen.findByText("Select contact")).toBeVisible();
    await user.press(await screen.findByTestId("contacts-saved-contact-contact-ada"));
    await flushTimers();

    expect(await screen.findByText("Name address")).toBeVisible();
    expect(await screen.findByTestId("contacts-add-address-name-input")).toBeVisible();
    expect(screen.queryByTestId("send-add-to-existing-contact-step")).toBeNull();
    await user.press(await screen.findByTestId("contacts-add-address-name-continue"));

    expect(await screen.findByText("Review address")).toBeVisible();
    await user.press(await screen.findByTestId("contacts-add-address-review-continue"));
    await flushTimers();

    expect(await screen.findByPlaceholderText("Enter address, ENS or contact")).toBeVisible();
    expect(await screen.findByText("Ada")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Add contact" })).toBeNull();
    expect(screen.queryByTestId("contacts-add-address-review")).toBeNull();
    expect(screen.queryByTestId("send-add-to-existing-contact-step")).toBeNull();
  });

  it("should show network contacts and open the address sheet for a contact with one address", async () => {
    const contacts = [
      mockContact({
        id: "contact-vincent",
        name: "Vincent",
        addresses: [
          mockContactAddress({
            id: "address-vincent-eth",
            currencyId: "ethereum",
            label: "Ethereum Main",
            address: VALID_ETHEREUM_RECIPIENT,
          }),
        ],
      }),
      mockContact({
        id: "contact-solana",
        name: "Solana contact",
        addresses: [
          mockContactAddress({
            id: "address-solana",
            currencyId: "solana",
            label: "Solana",
            address: "SolanaAddress123",
          }),
        ],
      }),
    ];
    const { user } = renderForAccount(accountEthereum, {}, { contactsEnabled: true, contacts });

    expect(await screen.findByTestId("contacts-compact-row-contact-vincent")).toBeVisible();
    expect(screen.queryByText("Solana contact")).toBeNull();

    await user.press(screen.getByTestId("contacts-compact-row-contact-vincent"));

    expect(await screen.findByText("Select Vincent's address")).toBeVisible();
    await user.press(screen.getByLabelText("Ethereum Main, " + VALID_ETHEREUM_RECIPIENT));

    expect(await screen.findByText("Review")).toBeVisible();
  });

  it("should list Me with only its addresses on the account network", async () => {
    const me = mockMeContact({
      addresses: [
        mockContactAddress({
          id: "address-me-eth",
          currencyId: "ethereum",
          label: "My Ethereum",
          address: VALID_ETHEREUM_RECIPIENT,
        }),
        mockContactAddress({
          id: "address-me-sol",
          currencyId: "solana",
          label: "My Solana",
          address: "SolanaAddress123",
        }),
      ],
    });
    const { user } = renderForAccount(
      accountEthereum,
      {},
      { contactsEnabled: true, contacts: [me] },
    );

    await user.press(await screen.findByTestId(`contacts-compact-row-${me.id}`));
    expect(await screen.findByLabelText("My Ethereum, " + VALID_ETHEREUM_RECIPIENT)).toBeVisible();
    expect(screen.queryByLabelText("My Solana, SolanaAddress123")).not.toBeOnTheScreen();
    await user.press(screen.getByLabelText("My Ethereum, " + VALID_ETHEREUM_RECIPIENT));

    expect(await screen.findByText("Review")).toBeVisible();
  });

  it("should not list Me without an address on the account network", async () => {
    renderForAccount(
      accountEthereum,
      {},
      { contactsEnabled: true, contacts: [mockMeContact({ addresses: [] })] },
    );

    expect(await screen.findByTestId("send-recipient-empty-contacts-state")).toBeVisible();
    expect(screen.queryByTestId("contacts-compact-row-contact-me")).not.toBeOnTheScreen();
  });

  it("should show the contact list with an empty search when going back after picking a contact", async () => {
    const vincent = mockContact({
      id: "contact-vincent-back",
      name: "Vincent",
      addresses: [
        mockContactAddress({
          id: "address-vincent-back-eth",
          currencyId: "ethereum",
          label: "Ethereum Main",
          address: VALID_ETHEREUM_RECIPIENT,
        }),
      ],
    });
    const { user } = renderForAccount(
      accountEthereum,
      {},
      { contactsEnabled: true, contacts: [vincent] },
    );

    await user.press(await screen.findByTestId("contacts-compact-row-contact-vincent-back"));
    await user.press(await screen.findByLabelText("Ethereum Main, " + VALID_ETHEREUM_RECIPIENT));
    expect(await screen.findByText("Review")).toBeVisible();

    await user.press(screen.getByLabelText("Back"));

    expect(await screen.findByTestId("recipient-input")).toHaveDisplayValue("");
    expect(screen.queryByTestId("send-recipient-card")).not.toBeOnTheScreen();
    expect(screen.getByTestId("contacts-compact-row-contact-vincent-back")).toBeVisible();
  });

  it("should keep the send title when the address sheet is open", async () => {
    const vincent = mockContact({
      id: "contact-vincent-header",
      name: "Vincent",
      addresses: [
        mockContactAddress({
          id: "address-vincent-header-eth",
          currencyId: "ethereum",
          label: "Ethereum Main",
          address: VALID_ETHEREUM_RECIPIENT,
        }),
      ],
    });
    const { user } = renderForAccount(
      accountEthereum,
      {},
      { contactsEnabled: true, contacts: [vincent] },
    );

    expect(await screen.findByText("Send ETH")).toBeVisible();

    await user.press(screen.getByTestId("contacts-compact-row-contact-vincent-header"));

    expect(await screen.findByText("Select Vincent's address")).toBeVisible();
    expect(screen.getByText("Send ETH")).toBeVisible();
    expect(screen.queryByText("Select address")).not.toBeOnTheScreen();
  });

  it("should open the address sheet when a contact has several network addresses", async () => {
    const contacts = [
      mockContact({
        id: "contact-benoit",
        name: "Benoit",
        addresses: [
          mockContactAddress({
            id: "address-benoit-main",
            currencyId: "ethereum",
            label: "Ethereum",
            address: VALID_ETHEREUM_RECIPIENT,
          }),
          mockContactAddress({
            id: "address-benoit-coinbase",
            currencyId: "ethereum",
            label: "Ethereum Coinbase",
            address: "0x1234567890123456789012345678901234567890",
          }),
        ],
      }),
    ];
    const { user } = renderForAccount(accountEthereum, {}, { contactsEnabled: true, contacts });

    await user.press(await screen.findByTestId("contacts-compact-row-contact-benoit"));

    expect(await screen.findByText("Select Benoit's address")).toBeVisible();

    await user.press(
      screen.getByLabelText("Ethereum Coinbase, 0x1234567890123456789012345678901234567890"),
    );

    expect(await screen.findByText("Review")).toBeVisible();
  });

  it("should explain why add contact is unavailable on an unsupported network", async () => {
    const { user } = renderForAccount(accountBitcoin, {}, { contactsEnabled: true });

    await user.paste(await screen.findByPlaceholderText("Enter address"), VALID_BITCOIN_RECIPIENT);
    await flushTimers();

    await user.press(await screen.findByRole("button", { name: "Add contact" }));

    expect(await screen.findByText("Bitcoin is not supported yet")).toBeVisible();
    expect(
      screen.getByText(
        "You can't add a Bitcoin address to your contacts yet. We're adding more cryptos over time.",
      ),
    ).toBeVisible();
  });

  describe("Family amount footer row", () => {
    afterEach(() => {
      mockEvmSendFlow = null;
    });

    it("should render the family row under the network fees and follow the amount", async () => {
      mockEvmSendFlow = { screens: [], AmountFooterRow: TestAmountFooterRow };
      const { user } = renderForAccount(accountEthereum);
      await driveToAmount(user, { recipient: VALID_ETHEREUM_RECIPIENT });

      const testIdsInOrder = screen.root
        .findAll(node => typeof node.props.testID === "string")
        .map(node => node.props.testID as string);
      expect(testIdsInOrder.indexOf("send-network-fees-value")).toBeGreaterThan(-1);
      expect(testIdsInOrder.indexOf("family-footer-row")).toBeGreaterThan(
        testIdsInOrder.indexOf("send-network-fees-value"),
      );

      await user.press(screen.getByTestId("send-quick-actions-half"));
      await flushTimers();

      const halfBalance = accountEthereum.spendableBalance.dividedBy(2).integerValue();
      expect(screen.getByTestId("family-footer-row")).toHaveTextContent(
        `${accountEthereum.id} ${halfBalance.toFixed()}`,
      );
    });

    it("should add no row for a family without one", async () => {
      const { user } = renderForAccount(accountEthereum);
      await driveToAmount(user, { recipient: VALID_ETHEREUM_RECIPIENT });

      expect(screen.getByTestId("send-network-fees-value")).toBeVisible();
      expect(screen.queryByTestId("family-footer-row")).not.toBeOnTheScreen();
    });
  });

  describe("Stellar (memo flow)", () => {
    it("Should walk through Recipient → Amount and reach the Signature step", async () => {
      const { user } = renderForAccount(accountStellar);

      await driveToAmount(user, { recipient: VALID_STELLAR_RECIPIENT, memo: MEMO_VALUE });

      await user.press(await screen.findByText("50%"));
      await user.press(screen.getByText("Review"));

      // The signature step is now rendered as a co-located overlay (the Device Intent Executor and
      // the bottom sheet it owns) instead of a dedicated navigation modal screen.
      expect(await screen.findByTestId("send-signature-step")).toBeOnTheScreen();
      expect(await screen.findByTestId("device-intent-executor")).toBeOnTheScreen();
    });

    it("Should stop with invalid recipient", async () => {
      const { user } = renderForAccount(accountStellar);

      await user.type(await screen.findByPlaceholderText("Enter address"), "invalid-recipient");

      expect(await screen.findByText("Incorrect address format")).toBeOnTheScreen();
    });

    it("Should stop with invalid amount", async () => {
      const { user } = renderForAccount(accountStellar);

      await driveToAmount(user, { recipient: VALID_STELLAR_RECIPIENT, memo: MEMO_VALUE });

      await user.press(screen.getByLabelText("Toggle currency"));

      for (const digit of "14") {
        const matches = screen.getAllByText(digit);
        await user.press(matches[matches.length - 1]);
        await flushTimers();
      }

      expect(await screen.findByText(/Balance cannot be below/)).toBeOnTheScreen();
    });

    it("should ask to confirm before sending without a memo", async () => {
      const { user } = renderForAccount(accountStellar);

      await user.paste(
        await screen.findByPlaceholderText("Enter address"),
        VALID_STELLAR_RECIPIENT,
      );
      await flushTimers();
      await user.press(await screen.findByText(/^Send to /));

      expect(await screen.findByTestId("send-skip-memo-confirm")).toBeOnTheScreen();
      await user.press(screen.getByTestId("send-skip-memo-confirm"));

      expect(await screen.findByText("Review")).toBeOnTheScreen();
    });

    it("should stay on recipient when refusing to skip the memo", async () => {
      const { user } = renderForAccount(accountStellar);

      await user.paste(
        await screen.findByPlaceholderText("Enter address"),
        VALID_STELLAR_RECIPIENT,
      );
      await flushTimers();
      await user.press(await screen.findByText(/^Send to /));

      expect(await screen.findByTestId("send-skip-memo-cancel")).toBeOnTheScreen();
      await user.press(screen.getByTestId("send-skip-memo-cancel"));

      expect(await screen.findByTestId("send-memo-input")).toBeOnTheScreen();
      expect(screen.queryByText("Review")).toBeNull();
    });

    it("should restore the memo field when going back from amount after skipping", async () => {
      const { user } = renderForAccount(accountStellar);

      await user.paste(
        await screen.findByPlaceholderText("Enter address"),
        VALID_STELLAR_RECIPIENT,
      );
      await flushTimers();
      await user.press(await screen.findByText(/^Send to /));
      await user.press(await screen.findByTestId("send-skip-memo-confirm"));
      expect(await screen.findByText("Review")).toBeOnTheScreen();

      await user.press(screen.getByLabelText("Back"));

      // The "no memo" choice made when skipping is dropped: the field comes back empty and
      // validating the recipient again asks for the confirmation instead of moving straight on.
      // The confirmation sheet stays mounted (the gorhom mock renders its content inline), so
      // staying on the recipient step is what tells us the memo state was reset.
      expect(await screen.findByTestId("send-memo-input")).toHaveDisplayValue("");

      await user.press(await screen.findByText(/^Send to /));
      await flushTimers();

      expect(screen.queryByText("Review")).toBeNull();
    });

    it("should not hand a memo-less recipient to the amount step left below the recipient", async () => {
      // Pay is the one entry point that starts a memo currency on the amount step, so the
      // recipient step gets pushed on top of it instead of replacing it.
      const { user } = renderForAccount(accountStellar, {
        recipient: VALID_STELLAR_RECIPIENT,
        skipRecipientStep: true,
        source: SEND_FLOW_SOURCE.PAY,
      });

      await user.press(await screen.findByLabelText("Edit recipient"));

      await user.paste(
        await screen.findByPlaceholderText("Enter address"),
        OTHER_VALID_STELLAR_RECIPIENT,
      );
      await flushTimers();
      await user.press(await screen.findByText(/^Send to /));
      await user.press(await screen.findByTestId("send-skip-memo-cancel"));

      // Going back lands on the amount step that is still mounted underneath, which has no memo
      // confirmation of its own, so the refused address must never have reached the transaction.
      await user.press(screen.getByLabelText("Back"));

      expect(await screen.findByLabelText("Edit recipient")).toBeVisible();
      expect(
        screen.getByDisplayValue(
          formatAddress(VALID_STELLAR_RECIPIENT, SEND_ADDRESS_FORMAT_OPTIONS),
        ),
      ).toBeVisible();
      expect(
        screen.queryByDisplayValue(
          formatAddress(OTHER_VALID_STELLAR_RECIPIENT, SEND_ADDRESS_FORMAT_OPTIONS),
        ),
      ).toBeNull();
    });
  });

  describe("Bitcoin custom fees (sat/vbyte)", () => {
    async function openCustomFees(user: ReturnType<typeof renderForAccount>["user"]) {
      // The fee selector bottom sheet content is rendered inline by the gorhom
      // mock, so the "Custom fees" link inside it is directly tappable. The
      // same label also appears once outside the sheet (in the lumen overlay
      // chrome), so we tap the last match.
      const matches = screen.getAllByText("Custom fees");
      await user.press(matches[matches.length - 1]);
    }

    it("Should open Custom fees, accept a valid sat/vbyte value, and return to Amount", async () => {
      const { user } = renderForAccount(accountBitcoin);
      await driveToAmount(user, { recipient: VALID_BITCOIN_RECIPIENT });

      await openCustomFees(user);

      const feeInput = screen.getByLabelText(/Fees amount \(sat\/vbyte\)/);
      fireEvent.changeText(feeInput, "10");

      await user.press(screen.getByText("Confirm"));
      expect(await screen.findByText("Review")).toBeOnTheScreen();
    });

    it("Should show 'Enter a valid number' for an invalid sat/vbyte value", async () => {
      const { user } = renderForAccount(accountBitcoin);
      await driveToAmount(user, { recipient: VALID_BITCOIN_RECIPIENT });

      await openCustomFees(user);

      const feeInput = screen.getByLabelText(/Fees amount \(sat\/vbyte\)/);
      fireEvent.changeText(feeInput, "0");

      expect(await screen.findByText("Enter a valid number")).toBeOnTheScreen();
    });
  });

  describe("EVM custom fees (gas)", () => {
    async function openCustomFees(user: ReturnType<typeof renderForAccount>["user"]) {
      const matches = screen.getAllByText("Custom fees");
      await user.press(matches[matches.length - 1]);
    }

    it("Should open Custom fees, accept valid gas values, and return to Amount", async () => {
      const { user } = renderForAccount(accountEthereum);
      await driveToAmount(user, { recipient: VALID_ETHEREUM_RECIPIENT });

      await openCustomFees(user);

      const maxFee = screen.getByLabelText(/Max fee \(Gwei\)/);
      const maxPriorityFee = screen.getByLabelText(/Max priority fee \(Gwei\)/);
      fireEvent.changeText(maxFee, "20");
      fireEvent.changeText(maxPriorityFee, "1");

      await user.press(screen.getByText("Confirm"));

      expect(await screen.findByText("Review")).toBeOnTheScreen();
    });

    it("Should show 'Enter a valid number' when max fee is zero", async () => {
      const { user } = renderForAccount(accountEthereum);
      await driveToAmount(user, { recipient: VALID_ETHEREUM_RECIPIENT });

      await openCustomFees(user);

      const maxFee = screen.getByLabelText(/Max fee \(Gwei\)/);
      fireEvent.changeText(maxFee, "0");

      expect(await screen.findByText("Enter a valid number")).toBeOnTheScreen();
    });
  });

  describe("Fee strategy (Slow / Medium / Fast)", () => {
    it("Bitcoin: selecting 'Fast' updates the strategy label on Amount", async () => {
      const { user } = renderForAccount(accountBitcoin);
      await driveToAmount(user, { recipient: VALID_BITCOIN_RECIPIENT });

      await user.press(screen.getByText("Fast"));

      const fastMatches = await screen.findAllByText("Fast");
      expect(fastMatches.length).toBeGreaterThan(1);
    });

    describe("EVM (gasOptions patched into the mock bridge)", () => {
      // The mock EVM bridge's `prepareTransaction` never sets
      // `transaction.gasOptions`, which the descriptor's `getOptions` reads
      // to expose Slow/Medium/Fast in the bottom sheet selector. We wrap
      // the cached bridge once so the preset UI has something to render —
      // restored in afterAll so we don't leak state to other test files.
      let restoreBridge: (() => void) | undefined;

      type PreparableBridge = {
        prepareTransaction: (
          account: unknown,
          transaction: Record<string, unknown>,
        ) => Promise<Record<string, unknown>>;
      };

      beforeAll(async () => {
        const bridge = (await getAccountBridge(
          accountEthereum,
          null,
        )) as unknown as PreparableBridge;
        const original = bridge.prepareTransaction.bind(bridge);
        bridge.prepareTransaction = async (account, tx) => {
          const next = await original(account, tx);
          return {
            ...next,
            gasOptions: {
              slow: {
                gasPrice: new BigNumber("20000000000"),
                maxFeePerGas: new BigNumber("20000000000"),
                maxPriorityFeePerGas: new BigNumber("1000000000"),
              },
              medium: {
                gasPrice: new BigNumber("30000000000"),
                maxFeePerGas: new BigNumber("30000000000"),
                maxPriorityFeePerGas: new BigNumber("1500000000"),
              },
              fast: {
                gasPrice: new BigNumber("50000000000"),
                maxFeePerGas: new BigNumber("50000000000"),
                maxPriorityFeePerGas: new BigNumber("2000000000"),
              },
            },
          };
        };
        restoreBridge = () => {
          bridge.prepareTransaction = original;
        };
      });

      afterAll(() => {
        restoreBridge?.();
      });

      it("Should reveal Slow/Medium/Fast presets and update the strategy label when 'Slow' is selected", async () => {
        const { user } = renderForAccount(accountEthereum);
        await driveToAmount(user, { recipient: VALID_ETHEREUM_RECIPIENT });

        await user.press(await screen.findByText("Slow"));

        const slowMatches = await screen.findAllByText("Slow");
        expect(slowMatches.length).toBeGreaterThan(1);
      });
    });

    it("Bitcoin: selecting a preset then entering an invalid amount surfaces the balance error", async () => {
      const { user } = renderForAccount(accountBitcoin);
      await driveToAmount(user, { recipient: VALID_BITCOIN_RECIPIENT });

      await user.press(screen.getByText("Fast"));

      await user.press(screen.getByLabelText("Toggle currency"));
      for (const digit of "99") {
        const matches = screen.getAllByText(digit);
        await user.press(matches[matches.length - 1]);
        await flushTimers();
      }

      expect(await screen.findByText("Get BTC")).toBeOnTheScreen();
    });

    it("Bitcoin: an invalid amount keeps Review disabled when Buy does not support the currency", async () => {
      const fetchRampCatalog = jest
        .spyOn(rampCatalogApi, "fetchRampCatalog")
        .mockResolvedValue({ onRamp: { moonpay: ["ethereum"] }, offRamp: {} });
      const { user } = renderForAccount(accountBitcoin);
      await driveToAmount(user, { recipient: VALID_BITCOIN_RECIPIENT });

      await user.press(screen.getByLabelText("Toggle currency"));
      for (const digit of "99") {
        const matches = screen.getAllByText(digit);
        await user.press(matches[matches.length - 1]);
        await flushTimers();
      }

      expect(fetchRampCatalog).toHaveBeenCalled();
      expect(await screen.findByRole("button", { name: "Review" })).toBeDisabled();
      expect(screen.queryByText("Get BTC")).not.toBeOnTheScreen();
      fetchRampCatalog.mockRestore();
    });
  });
});
