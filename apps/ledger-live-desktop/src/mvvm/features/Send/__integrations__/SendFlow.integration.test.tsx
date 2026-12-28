import React from "react";
import BigNumber from "bignumber.js";
import { fireEvent, within } from "tests/testSetup";
import { HttpResponse, http, server } from "tests/server";
import userEvent from "@testing-library/user-event";
import { track } from "@shared/analytics";
import { NotEnoughBalance, NotEnoughGas } from "@ledgerhq/ledger-wallet-framework/errors";
import { bitcoinPickingStrategy } from "@ledgerhq/live-common/families/bitcoin/types";
import type { Transaction } from "@ledgerhq/live-common/generated/types";
import { SEND_FLOW_SOURCE } from "@ledgerhq/live-common/flows/send/types";
import {
  holdRent,
  markRentSubmitted,
  resetRentsForTests,
} from "@ledgerhq/live-common/bridge/generic-coin-framework/sponsoredRents";
import { SponsoredTransferBlockedError } from "@ledgerhq/live-common/bridge/generic-coin-framework/sponsoredTransfer";
import { TRX_APPROVED_OFFER } from "@ledgerhq/live-common/flows/send/sponsored/fixtures/approvedOffer";
import {
  RENT,
  RENT_DELIVERED,
  RENT_PAID_ONLY,
  RENT_TERMS,
} from "@ledgerhq/live-common/flows/send/sponsored/fixtures/rent";
import { SponsoredDeliveryTimeoutError } from "@ledgerhq/live-common/flows/send/sponsored/errors";
import { RENT_HOLD_REFRESH_INTERVAL_MS } from "@ledgerhq/live-common/flows/send/sponsored/usePendingRentDelivery";
import type { SponsoredCoinApi } from "@ledgerhq/live-common/bridge/generic-coin-framework/sponsored";
import { getPendingNativeSpent } from "@ledgerhq/live-common/bridge/generic-coin-framework/utils";
import type { Operation, SignedOperation } from "@ledgerhq/types-live";
import {
  SPONSORED_FAILURE_KIND,
  SPONSORED_PHASE,
} from "@ledgerhq/live-common/flows/send/sponsored/types";
import { mockContact, mockContactAddress } from "@domain/entity-contact/schema.mock";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { CounterValuesStateRaw } from "@domain/entity-market-countervalues";
import { openURL } from "~/renderer/linking";
import {
  TRON_USDT_FEE_ASSET,
  createMockTronUsdtAccount,
} from "../screens/Recipient/__integrations__/__fixtures__/accounts";
import {
  act,
  createBitcoinAccount,
  createEthereumAccount,
  createRippleAccount,
  createMinimalBtcTransaction,
  createMinimalEvmTransaction,
  createMinimalTronTransaction,
  createResolvedStatus,
  createTronAccount,
  mockSponsoredOrchestrationActions,
  navigateToAmountScreen,
  openCoinControlScreen,
  openCustomFeesScreen,
  openFeeMenu,
  renderSendFlow,
  resetSendFlowTestState,
  screen,
  waitFor,
  setMockBridgeRecipientValidation,
  setMockBalanceTypeConfig,
  setMockDeviceActionResult,
  setMockOrchestrationState,
  setMockScannedCode,
  setMockContacts,
  setMockLLDCoinFamily,
  setMockSponsoredSeam,
  setMockStatus,
  setMockStatusResolver,
  setMockBridgeStatusResolver,
  setMockTransaction,
  VALID_BTC_RECIPIENT,
  VALID_EVM_RECIPIENT,
  VALID_XRP_RECIPIENT,
  VALID_TRON_RECIPIENT,
} from "../__mocks__/sendFlowTestUtils";

type MockExecutorProps = Readonly<{
  intent: { onResult?: (signedOperation: SignedOperation) => void };
  onIntentJobComplete: () => void;
}>;

let mockExecutorProps: MockExecutorProps | null = null;

jest.mock("LLD/components/DeviceIntentExecutor", () => ({
  buildDeviceInitializationInput: jest.fn(() => Promise.resolve({ appRequest: {} })),
  DeviceIntentExecutor: (props: MockExecutorProps) => {
    mockExecutorProps = props;
    return <div data-testid="mock-device-intent-executor" />;
  },
}));

jest.mock("~/renderer/linking", () => ({
  ...jest.requireActual("~/renderer/linking"),
  openURL: jest.fn(),
}));

const SIGNED_OPERATION = { signature: "0xsigned" } as unknown as SignedOperation;

function deferBroadcast() {
  // Mocked in sendFlowTestUtils, which loads after this file's imports.
  const { useBroadcast } = jest.requireMock<{ useBroadcast: () => jest.Mock }>(
    "@ledgerhq/live-common/hooks/useBroadcast",
  );
  const broadcast = useBroadcast();
  const settle: { resolve: (operation: Operation) => void } = { resolve: () => undefined };
  broadcast.mockImplementationOnce(
    () => new Promise<Operation>(resolve => (settle.resolve = resolve)),
  );
  return { broadcast, resolve: (operation: Operation) => settle.resolve(operation) };
}

function refreshTransaction() {
  const useBridgeTransaction = jest.requireMock<jest.Mock>(
    "@ledgerhq/live-common/bridge/useBridgeTransaction",
  );
  const bridgeTransaction = useBridgeTransaction.mock.results.at(-1)?.value;
  bridgeTransaction.updateTransaction((transaction: Transaction) => ({
    ...transaction,
    nonce: 2,
  }));
}

const sponsoredEvents = () =>
  jest
    .mocked(track)
    .mock.calls.filter(([event]) => event.startsWith("gas_sponsorship_"))
    .map(([event, properties]) => ({ event, properties }));

const setupFakeTimersUser = () =>
  userEvent.setup({ advanceTimers: jest.advanceTimersByTime, pointerEventsCheck: 0 });

const NO_TOP_UP = { total: 0n, forPayment: 0n };

function mockTronifySeam(overrides: Partial<SponsoredCoinApi> = {}) {
  setMockSponsoredSeam({
    listFeeOptions: jest.fn().mockResolvedValue([
      { id: "tronify", feeAsset: TRON_USDT_FEE_ASSET },
      { id: "standard", feeAsset: { type: "native" } },
    ]),
    estimateSponsoredFeeQuote: jest.fn().mockResolvedValue({
      feeAsset: TRON_USDT_FEE_ASSET,
      value: 3_200_000n,
      originalValue: 6_430_000n,
      networkFees: { rentPayment: 0n, transfer: 0n },
      topUp: NO_TOP_UP,
    }),
    ...overrides,
  });
}

/** 1 TRX and 1 USDT are both worth $1. */
const DOLLAR_RATES: CounterValuesStateRaw = {
  status: {},
  "USD tron": { latest: 1 },
  "USD tron/trc20/tr7nhqjekqxgtci8q8zy4pl8otszgjlj6t": { latest: 1 },
};

const TRX_FEE_ASSET = { type: "native", unit: getCryptoCurrencyById("tron").units[0] } as const;

/** Lists Tronify in USDT and in TRX, quoting each option for its own asset. */
function mockTronifySeamWithTrx(overrides: Partial<SponsoredCoinApi> = {}) {
  mockTronifySeam({
    listFeeOptions: jest.fn().mockResolvedValue([
      { id: "tronify", feeAsset: TRON_USDT_FEE_ASSET },
      { id: "tronify-trx", feeAsset: TRX_FEE_ASSET },
      { id: "standard", feeAsset: { type: "native" } },
    ]),
    estimateSponsoredFeeQuote: jest.fn((_intent: unknown, feeOptionId?: string) =>
      Promise.resolve(
        feeOptionId === "tronify-trx"
          ? {
              feeAsset: TRX_FEE_ASSET,
              value: 2_000_000n,
              originalValue: 6_430_000n,
              networkFees: { rentPayment: 268_000n, transfer: 132_000n },
              topUp: NO_TOP_UP,
            }
          : {
              feeAsset: TRON_USDT_FEE_ASSET,
              value: 3_200_000n,
              originalValue: 6_430_000n,
              networkFees: { rentPayment: 0n, transfer: 0n },
              topUp: NO_TOP_UP,
            },
      ),
    ),
    ...overrides,
  });
}

async function navigateToRentSignature(
  user: ReturnType<typeof renderSendFlow>["user"],
  feeOptionId = "tronify",
) {
  await navigateToAmountScreen(user, VALID_TRON_RECIPIENT);

  await user.click(await screen.findByTestId("send-fee-payment-entry"));
  expect(await screen.findByTestId("send-fee-payment-options")).toBeVisible();

  await user.click(screen.getByTestId(`send-fee-payment-option-${feeOptionId}`));
  await user.click(screen.getByTestId("send-fee-payment-confirm"));
  expect(await screen.findByTestId("send-amount-step")).toBeVisible();

  const reviewButton = await screen.findByTestId("send-review-button");
  const reviewButtonLeftLoading = () => expect(reviewButton).toHaveTextContent(/\S/);
  await waitFor(reviewButtonLeftLoading);

  await user.click(reviewButton);
  expect(await screen.findByTestId("send-sponsored-rent-signature")).toBeVisible();
}

describe("Send Flow Integration", () => {
  const ethereumAccount = createEthereumAccount();
  const bitcoinAccount = createBitcoinAccount();
  const rippleAccount = createRippleAccount();

  beforeEach(() => {
    resetSendFlowTestState("evm");
  });

  describe("Recipient step", () => {
    it("should start on recipient for a regular send", async () => {
      renderSendFlow(ethereumAccount);

      expect(await screen.findByTestId("send-recipient-input")).toBeVisible();
      expect(screen.queryByTestId("send-amount-step")).not.toBeInTheDocument();
    });

    it("should start on amount when opened from a contact", async () => {
      renderSendFlow(ethereumAccount, {
        recipient: VALID_EVM_RECIPIENT,
        skipRecipientStep: true,
      });

      expect(await screen.findByTestId("send-amount-step")).toBeVisible();
      expect(screen.getByTestId("send-amount-input")).toBeVisible();
    });

    it("should start on amount when opened from Pay", async () => {
      const { user } = renderSendFlow(ethereumAccount, {
        recipient: VALID_EVM_RECIPIENT,
        skipRecipientStep: true,
        source: SEND_FLOW_SOURCE.PAY,
      });

      expect(await screen.findByTestId("send-amount-step")).toBeVisible();
      expect(screen.getByTestId("send-edit-recipient-button")).toBeVisible();
      await waitFor(() => expect(screen.getByDisplayValue("0xabcdef...cdefabcd")).toBeVisible());
      expect(screen.queryByTestId("send-recipient-card-send")).not.toBeInTheDocument();

      await user.type(screen.getByTestId("send-amount-input"), "1");

      expect(screen.queryByText(/recipientrequired/i)).not.toBeInTheDocument();
    });

    it("should keep the recipient step when a direct recipient is empty", async () => {
      renderSendFlow(ethereumAccount, {
        recipient: "   ",
        skipRecipientStep: true,
      });

      expect(await screen.findByTestId("send-recipient-input")).toBeVisible();
      expect(screen.queryByTestId("send-amount-step")).not.toBeInTheDocument();
    });

    it("should keep the recipient step when Pay has no recipient", async () => {
      renderSendFlow(ethereumAccount, { source: SEND_FLOW_SOURCE.PAY });

      expect(await screen.findByTestId("send-recipient-input")).toBeVisible();
      expect(screen.queryByTestId("send-amount-step")).not.toBeInTheDocument();
    });

    it("should start on amount when Pay opens a memo currency", async () => {
      const { user } = renderSendFlow(rippleAccount, {
        recipient: VALID_XRP_RECIPIENT,
        skipRecipientStep: true,
        source: SEND_FLOW_SOURCE.PAY,
      });

      expect(await screen.findByTestId("send-amount-step")).toBeVisible();
      expect(screen.getByTestId("send-amount-input")).toBeVisible();
      expect(screen.getByTestId("send-edit-recipient-button")).toBeVisible();
      expect(screen.queryByTestId("send-recipient-input")).not.toBeInTheDocument();
      expect(screen.queryByTestId("send-memo-input")).not.toBeInTheDocument();
      await waitFor(() => expect(screen.getByDisplayValue("rHb9CJAW...4bwdtyTh")).toBeVisible());

      await user.type(screen.getByTestId("send-amount-input"), "1");

      expect(screen.queryByText(/recipientrequired/i)).not.toBeInTheDocument();
    });

    it("should keep the recipient step when a contact skip opens a memo currency", async () => {
      renderSendFlow(rippleAccount, {
        recipient: VALID_XRP_RECIPIENT,
        skipRecipientStep: true,
      });

      expect(await screen.findByTestId("send-recipient-input")).toBeVisible();
      expect(screen.getByTestId("send-recipient-input")).toHaveValue(VALID_XRP_RECIPIENT);
      expect(screen.queryByTestId("send-amount-step")).not.toBeInTheDocument();
    });

    it("shows only contacts with addresses on the recipient network and advances directly for one address", async () => {
      setMockContacts([
        mockContact({
          id: "contact-vincent",
          name: "Vincent",
          addresses: [
            mockContactAddress({
              id: "address-vincent-eth",
              currencyId: "ethereum",
              label: "Ethereum Main",
              address: VALID_EVM_RECIPIENT,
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
      ]);
      const { user } = renderSendFlow(ethereumAccount);

      expect(await screen.findByTestId("contacts-compact-row-contact-vincent")).toBeVisible();
      expect(screen.queryByText("Solana contact")).not.toBeInTheDocument();

      await user.click(screen.getByTestId("contacts-compact-row-contact-vincent"));
      expect(await screen.findByTestId("send-amount-step")).toBeVisible();
    });

    it("replaces the Pay contact from the recipient bar without stacking back history", async () => {
      const contacts = [
        mockContact({
          id: "contact-alice",
          name: "Alice",
          addresses: [
            mockContactAddress({
              id: "address-alice",
              currencyId: "ethereum",
              address: VALID_EVM_RECIPIENT,
            }),
          ],
        }),
        mockContact({
          id: "contact-bob",
          name: "Bob",
          addresses: [
            mockContactAddress({
              id: "address-bob",
              currencyId: "ethereum",
              address: VALID_EVM_RECIPIENT,
            }),
          ],
        }),
      ];
      setMockContacts(contacts);
      const { user } = renderSendFlow(
        ethereumAccount,
        {
          recipient: VALID_EVM_RECIPIENT,
          skipRecipientStep: true,
          source: SEND_FLOW_SOURCE.PAY,
        },
        contacts,
      );

      expect(await screen.findByDisplayValue("Alice")).toBeVisible();
      await user.click(screen.getByTestId("send-edit-recipient-button"));
      fireEvent.change(await screen.findByTestId("send-recipient-input"), {
        target: { value: "" },
      });
      const introduction = await screen.findByTestId("contacts-feature-introduction-dialog");
      await user.click(within(introduction).getByRole("button", { name: "Close" }));
      expect(screen.queryByRole("button", { name: /back/i })).not.toBeInTheDocument();

      await user.click(await screen.findByTestId("contacts-compact-row-contact-bob"));

      expect(await screen.findByTestId("send-amount-step")).toBeVisible();
      expect(await screen.findByDisplayValue("Bob")).toBeVisible();
      expect(screen.queryByDisplayValue("Alice")).not.toBeInTheDocument();

      await user.click(screen.getByTestId("send-edit-recipient-button"));
      expect(await screen.findByTestId("send-recipient-input")).toBeVisible();
      expect(screen.queryByRole("button", { name: /back/i })).not.toBeInTheDocument();
    });

    it("opens address selection when a contact has several addresses on the recipient network", async () => {
      setMockContacts([
        mockContact({
          id: "contact-benoit",
          name: "Benoit",
          addresses: [
            mockContactAddress({
              id: "address-benoit-main",
              currencyId: "ethereum",
              label: "Ethereum",
              address: VALID_EVM_RECIPIENT,
            }),
            mockContactAddress({
              id: "address-benoit-coinbase",
              currencyId: "ethereum",
              label: "Ethereum Coinbase",
              address: "0x1234567890123456789012345678901234567890",
            }),
          ],
        }),
      ]);
      const { user } = renderSendFlow(ethereumAccount);

      await user.click(await screen.findByTestId("contacts-compact-row-contact-benoit"));

      expect(await screen.findByTestId("send-recipient-contact-address-selection")).toBeVisible();
      expect(screen.getAllByText("Select address")).toHaveLength(2);
      expect(screen.getAllByText("Benoit")).toHaveLength(2);
      expect(screen.queryByTestId("send-recipient-input")).not.toBeInTheDocument();

      await user.click(
        screen.getByTestId("send-recipient-contact-address-address-benoit-coinbase"),
      );
      expect(await screen.findByTestId("send-amount-step")).toBeVisible();
    });

    it("requires choosing an address when searching for a contact with several network addresses", async () => {
      setMockContacts([
        mockContact({
          id: "contact-benoit",
          name: "Benoit",
          addresses: [
            mockContactAddress({
              id: "address-benoit-main",
              currencyId: "ethereum",
              label: "Ethereum",
              address: VALID_EVM_RECIPIENT,
            }),
            mockContactAddress({
              id: "address-benoit-coinbase",
              currencyId: "ethereum",
              label: "Ethereum Coinbase",
              address: "0x1234567890123456789012345678901234567890",
            }),
          ],
        }),
      ]);
      const { user } = renderSendFlow(ethereumAccount);

      await user.type(await screen.findByTestId("send-recipient-input"), "Benoit");

      expect(await screen.findByTestId("contacts-compact-row-contact-benoit")).toBeVisible();
      expect(screen.queryByTestId("send-recipient-card")).not.toBeInTheDocument();
      expect(screen.queryByTestId("send-matched-address-button")).not.toBeInTheDocument();

      await user.click(screen.getByTestId("contacts-compact-row-contact-benoit"));
      expect(await screen.findByTestId("send-recipient-contact-address-selection")).toBeVisible();

      await user.click(
        screen.getByTestId("send-recipient-contact-address-address-benoit-coinbase"),
      );

      expect(await screen.findByTestId("send-amount-step")).toBeVisible();
      expect(screen.queryByTestId("send-recipient-card")).not.toBeInTheDocument();
    });

    it("should add a new contact from the recipient card and return to recipient after review", async () => {
      setMockContacts([], true);
      const { user } = renderSendFlow(ethereumAccount);

      await user.type(await screen.findByTestId("send-recipient-input"), VALID_EVM_RECIPIENT);
      await user.click(await screen.findByTestId("send-recipient-card-add-contact"));

      expect(await screen.findByTestId("send-add-contact-step")).toBeVisible();
      await user.click(screen.getByTestId("send-add-contact-new"));

      expect(await screen.findByTestId("send-add-new-contact-step")).toBeVisible();
      const nameInput = screen.getByTestId("contacts-add-contact-name-input");
      await user.type(nameInput, "Benoit");
      await user.click(screen.getByTestId("contacts-add-contact-save"));

      expect(await screen.findByTestId("contacts-add-address-name-input")).toBeVisible();
      expect(screen.queryByTestId("send-recipient-input")).not.toBeInTheDocument();
      expect(screen.queryByTestId("send-add-new-contact-step")).not.toBeInTheDocument();

      await user.click(screen.getByTestId("contacts-add-address-name-continue"));

      expect(await screen.findByTestId("contacts-add-address-review")).toBeVisible();
      expect(screen.queryByTestId("send-recipient-input")).not.toBeInTheDocument();

      await user.click(screen.getByTestId("contacts-add-address-review-continue"));

      expect(await screen.findByTestId("send-recipient-input")).toBeVisible();
      expect(screen.queryByTestId("contacts-add-address-review")).not.toBeInTheDocument();
    });

    it("should add the recipient to an existing contact and return to recipient after review", async () => {
      setMockContacts(
        [
          mockContact({
            id: "contact-ada",
            name: "Ada",
            addresses: [],
          }),
        ],
        true,
      );
      const { user } = renderSendFlow(ethereumAccount);

      await user.type(await screen.findByTestId("send-recipient-input"), VALID_EVM_RECIPIENT);
      await user.click(await screen.findByTestId("send-recipient-card-add-contact"));

      expect(await screen.findByTestId("send-add-contact-step")).toBeVisible();
      await user.click(screen.getByTestId("send-add-contact-existing"));

      expect(await screen.findByTestId("send-add-to-existing-contact-step")).toBeVisible();
      await user.click(screen.getByTestId("contacts-saved-row-contact-ada"));

      expect(await screen.findByTestId("contacts-add-address-name-input")).toBeVisible();
      expect(screen.queryByTestId("send-add-to-existing-contact-step")).not.toBeInTheDocument();

      await user.click(screen.getByTestId("contacts-add-address-name-continue"));

      expect(await screen.findByTestId("contacts-add-address-review")).toBeVisible();

      await user.click(screen.getByTestId("contacts-add-address-review-continue"));

      expect(await screen.findByTestId("send-recipient-input")).toBeVisible();
      expect(screen.queryByTestId("contacts-add-address-review")).not.toBeInTheDocument();
    });

    it("should show the collapsable security card collapsed by default and expand on click", async () => {
      const { user } = renderSendFlow(ethereumAccount);

      expect(await screen.findByTestId("send-recipient-intro-card")).toBeVisible();
      expect(screen.queryByTestId("send-recipient-security-content")).not.toBeInTheDocument();
      expect(screen.queryByTestId("send-recent-addresses-section")).not.toBeInTheDocument();
      expect(screen.queryByTestId("send-my-accounts-section")).not.toBeInTheDocument();

      await user.click(screen.getByTestId("send-recipient-security-toggle"));

      expect(screen.getByTestId("send-recipient-security-content")).toBeVisible();

      await user.click(screen.getByTestId("send-recipient-security-toggle"));

      expect(screen.queryByTestId("send-recipient-security-content")).not.toBeInTheDocument();
    });

    it("should open the recent history step for a new address and return to recipient", async () => {
      const { user } = renderSendFlow(ethereumAccount);
      const recipientInput = await screen.findByTestId("send-recipient-input");

      await user.type(recipientInput, VALID_EVM_RECIPIENT);

      expect(await screen.findByTestId("send-recent-history-warning")).toBeVisible();

      await user.click(screen.getByRole("button", { name: /learn more/i }));

      expect(await screen.findByTestId("send-recipient-recent-history-step")).toBeVisible();
      expect(screen.queryByTestId("send-recent-history-warning")).not.toBeInTheDocument();

      await user.click(screen.getByTestId("send-recipient-recent-history-step-close"));

      await waitFor(() => {
        expect(screen.queryByTestId("send-recipient-recent-history-step")).not.toBeInTheDocument();
        expect(screen.getByTestId("send-recent-history-warning")).toBeVisible();
      });
    });

    it("should open the QR scanner from the empty recipient field and fill it with the scanned address", async () => {
      setMockScannedCode(`ethereum:${VALID_EVM_RECIPIENT}`);
      const { user } = renderSendFlow(ethereumAccount);

      expect(await screen.findByTestId("send-recipient-intro-card")).toBeVisible();

      await user.click(screen.getByRole("button", { name: /qr/i }));

      expect(await screen.findByTestId("send-recipient-qr-scanner")).toBeVisible();
      expect(screen.queryByTestId("send-recipient-intro-card")).not.toBeInTheDocument();

      await user.click(screen.getByTestId("mock-qrcode-pick"));

      await waitFor(() => {
        expect(screen.queryByTestId("send-recipient-qr-scanner")).not.toBeInTheDocument();
      });
      expect(screen.getByTestId("send-recipient-input")).toHaveValue(VALID_EVM_RECIPIENT);
    });

    it("should show the clear button instead of the QR icon once the recipient field has content", async () => {
      const { user } = renderSendFlow(ethereumAccount);
      const recipientInput = await screen.findByTestId("send-recipient-input");

      expect(screen.getByRole("button", { name: /qr/i })).toBeVisible();

      await user.type(recipientInput, VALID_EVM_RECIPIENT);

      expect(screen.queryByRole("button", { name: /qr/i })).not.toBeInTheDocument();

      await user.click(screen.getByRole("button", { name: /clear/i }));

      expect(recipientInput).toHaveValue("");
      expect(screen.getByRole("button", { name: /qr/i })).toBeVisible();
    });

    it("should close the QR scanner as soon as the user types an address", async () => {
      const { user } = renderSendFlow(ethereumAccount);
      const recipientInput = await screen.findByTestId("send-recipient-input");

      await user.click(screen.getByRole("button", { name: /qr/i }));
      expect(await screen.findByTestId("send-recipient-qr-scanner")).toBeVisible();

      await user.type(recipientInput, VALID_EVM_RECIPIENT);

      await waitFor(() => {
        expect(screen.queryByTestId("send-recipient-qr-scanner")).not.toBeInTheDocument();
      });
    });

    it("should not show the recent history warning for an address already sent to", async () => {
      const accountWithHistory = createEthereumAccount({
        operations: [
          {
            id: "outgoing-op-1",
            hash: "outgoing-op-1",
            type: "OUT",
            value: new BigNumber("1000"),
            fee: new BigNumber(100),
            senders: ["0x1234567890abcdef1234567890abcdef12345678"],
            recipients: [VALID_EVM_RECIPIENT],
            accountId: "mock-account-id",
            date: new Date("2026-03-01T10:00:00.000Z"),
            blockHeight: 1,
            blockHash: "block-1",
            extra: {},
          },
        ],
      });
      const { user } = renderSendFlow(accountWithHistory);
      const recipientInput = await screen.findByTestId("send-recipient-input");

      await user.type(recipientInput, VALID_EVM_RECIPIENT);

      expect(await screen.findByTestId("send-matched-address-button")).toBeVisible();
      expect(screen.queryByTestId("send-recent-history-warning")).not.toBeInTheDocument();
    });
  });

  describe("Happy path: send to valid recipient", () => {
    it("should navigate from recipient to amount screen", async () => {
      setMockTransaction(
        createMinimalEvmTransaction({
          amount: new BigNumber("10000000000000000"),
          recipient: VALID_EVM_RECIPIENT,
        }),
      );

      const { user } = renderSendFlow(ethereumAccount);
      const recipientInput = await screen.findByTestId("send-recipient-input");
      await user.type(recipientInput, VALID_EVM_RECIPIENT);
      const matchedButton = await screen.findByTestId("send-matched-address-button");
      await user.click(matchedButton);

      expect(await screen.findByTestId("send-amount-step")).toBeVisible();
      expect(screen.getByTestId("send-review-button")).not.toBeDisabled();
    });

    it("should navigate to signature step after review", async () => {
      setMockTransaction(
        createMinimalEvmTransaction({
          amount: new BigNumber("10000000000000000"),
          recipient: VALID_EVM_RECIPIENT,
        }),
      );

      const { user } = renderSendFlow(ethereumAccount);
      await navigateToAmountScreen(user);
      await user.click(screen.getByTestId("send-review-button"));

      expect(await screen.findByTestId("send-signature-step")).toBeVisible();
    });
  });

  describe("Invalid amount", () => {
    it("should show get-funds button when balance is insufficient", async () => {
      setMockTransaction(
        createMinimalEvmTransaction({
          amount: new BigNumber("99000000000000000000"),
          recipient: VALID_EVM_RECIPIENT,
        }),
      );
      setMockStatus(createResolvedStatus({ amount: new NotEnoughBalance() }));

      const { user } = renderSendFlow(ethereumAccount);
      await navigateToAmountScreen(user);

      expect(await screen.findByTestId("send-get-funds-button")).toBeVisible();
    });

    it("should keep review disabled when balance is insufficient and Buy does not support the currency", async () => {
      let catalogServed = false;
      server.use(
        http.get("https://buy.api.live.ledger.com/buy/v1/provider/currencies", () => {
          catalogServed = true;
          return HttpResponse.json({ onRamp: { moonpay: ["bitcoin"] } });
        }),
      );
      setMockTransaction(
        createMinimalEvmTransaction({
          amount: new BigNumber("99000000000000000000"),
          recipient: VALID_EVM_RECIPIENT,
        }),
      );
      setMockStatus(createResolvedStatus({ amount: new NotEnoughBalance() }));

      const { user } = renderSendFlow(ethereumAccount);
      await navigateToAmountScreen(user);

      // An unloaded catalog also reports the currency unavailable: assert once it has answered.
      await waitFor(() => expect(catalogServed).toBe(true));
      expect(await screen.findByTestId("send-review-button")).toBeDisabled();
      expect(screen.queryByTestId("send-get-funds-button")).not.toBeInTheDocument();
    });

    it("should disable review when no amount is entered", async () => {
      setMockTransaction(
        createMinimalEvmTransaction({ amount: new BigNumber(0), recipient: VALID_EVM_RECIPIENT }),
      );

      const { user } = renderSendFlow(ethereumAccount);
      await navigateToAmountScreen(user);

      expect(screen.getByTestId("send-review-button")).toBeDisabled();
    });
  });

  describe("Invalid recipient", () => {
    it("should not allow proceeding with invalid address", async () => {
      const { InvalidAddress } = jest.requireActual("@ledgerhq/ledger-wallet-framework/errors");
      setMockBridgeRecipientValidation({
        errors: { recipient: new InvalidAddress() },
        warnings: {},
        isLoading: false,
      });

      const { user } = renderSendFlow(ethereumAccount);
      const recipientInput = await screen.findByTestId("send-recipient-input");
      await user.type(recipientInput, "not-a-valid-address");

      expect(await screen.findByTestId("address-validation-status")).toBeVisible();
      expect(screen.queryByTestId("send-matched-address-button")).not.toBeInTheDocument();
    });
  });

  describe("Fee strategy", () => {
    it("should display network fees row on amount screen", async () => {
      setMockTransaction(
        createMinimalEvmTransaction({ amount: new BigNumber(0), recipient: VALID_EVM_RECIPIENT }),
      );

      const { user } = renderSendFlow(ethereumAccount);
      await navigateToAmountScreen(user);

      expect(screen.getByTestId("send-network-fees-row")).toBeVisible();
    });

    it("should show fee menu trigger for EVM currencies", async () => {
      setMockTransaction(
        createMinimalEvmTransaction({ amount: new BigNumber(0), recipient: VALID_EVM_RECIPIENT }),
      );

      const { user } = renderSendFlow(ethereumAccount);
      await navigateToAmountScreen(user);

      expect(screen.getByTestId("send-network-fees-menu-trigger")).toBeVisible();
    });

    it("should update the selected strategy when picking a preset", async () => {
      setMockTransaction(
        createMinimalEvmTransaction({ amount: new BigNumber(0), recipient: VALID_EVM_RECIPIENT }),
      );
      const feeByStrategy: Record<string, number> = { slow: 100, medium: 200, fast: 300 };
      setMockBridgeStatusResolver((transaction: Transaction) => {
        const strategy = "feesStrategy" in transaction ? transaction.feesStrategy : null;
        return createResolvedStatus(
          {},
          { estimatedFees: new BigNumber(feeByStrategy[strategy ?? ""] ?? 0) },
        );
      });

      const { user } = renderSendFlow(ethereumAccount);
      await navigateToAmountScreen(user);

      expect(screen.getByTestId("send-network-fees-menu-trigger")).toHaveTextContent(/medium/i);

      await openFeeMenu(user);
      await user.click(await screen.findByTestId("send-fees-preset-fast"));

      await waitFor(() =>
        expect(screen.getByTestId("send-network-fees-menu-trigger")).toHaveTextContent(/fast/i),
      );
    });
  });

  describe("Amount footer row slot", () => {
    const FamilyFooterRow = ({ transaction }: { transaction: Transaction }) => (
      <div data-testid="family-footer-row">{transaction.amount.toFixed()}</div>
    );

    it("renders the family row under the network fees and follows the amount", async () => {
      setMockLLDCoinFamily({ SendAmountFooterRow: FamilyFooterRow });
      setMockTransaction(
        createMinimalEvmTransaction({ amount: new BigNumber(0), recipient: VALID_EVM_RECIPIENT }),
      );

      const { user } = renderSendFlow(ethereumAccount);
      await navigateToAmountScreen(user);

      const feesRow = screen.getByTestId("send-network-fees-row");
      const footerRow = screen.getByTestId("family-footer-row");
      expect(footerRow).toHaveTextContent("0");
      expect(feesRow.compareDocumentPosition(footerRow)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
      expect(
        within(screen.getByTestId("send-amount-footer")).getByTestId("family-footer-row"),
      ).toBe(footerRow);

      await user.click(screen.getByTestId("send-quick-actions-half"));

      await waitFor(() =>
        expect(screen.getByTestId("family-footer-row")).toHaveTextContent(
          ethereumAccount.spendableBalance.dividedBy(2).toFixed(),
        ),
      );
    });

    it("mounts both the amount effect and the footer row when a family declares both", async () => {
      const FamilyAmountEffect = jest.fn(() => null);
      setMockLLDCoinFamily({
        SendAmountEffect: FamilyAmountEffect,
        SendAmountFooterRow: FamilyFooterRow,
      });
      setMockTransaction(
        createMinimalEvmTransaction({ amount: new BigNumber(0), recipient: VALID_EVM_RECIPIENT }),
      );

      const { user } = renderSendFlow(ethereumAccount);
      await navigateToAmountScreen(user);

      expect(screen.getByTestId("family-footer-row")).toBeVisible();
      expect(FamilyAmountEffect).toHaveBeenCalledWith(
        expect.objectContaining({ account: ethereumAccount }),
        undefined,
      );
    });

    it("adds no row for a family that declares none", async () => {
      setMockTransaction(
        createMinimalEvmTransaction({ amount: new BigNumber(0), recipient: VALID_EVM_RECIPIENT }),
      );

      const { user } = renderSendFlow(ethereumAccount);
      await navigateToAmountScreen(user);

      expect(screen.getByTestId("send-network-fees-row")).toBeVisible();
      expect(screen.queryByTestId("family-footer-row")).not.toBeInTheDocument();
    });
  });

  describe("Custom fees", () => {
    it("should apply EVM custom fees on the happy path", async () => {
      setMockTransaction(
        createMinimalEvmTransaction({
          amount: new BigNumber("10000000000000000"),
          recipient: VALID_EVM_RECIPIENT,
          maxPriorityFeePerGas: new BigNumber("2000000000"),
          maxFeePerGas: new BigNumber("10000000000"),
        }),
      );

      const { user } = renderSendFlow(ethereumAccount);
      await navigateToAmountScreen(user);
      await openCustomFeesScreen(user);

      expect(await screen.findAllByRole("textbox")).toHaveLength(2);
      expect(screen.getByRole("button", { name: /confirm/i })).not.toBeDisabled();

      await user.click(screen.getByRole("button", { name: /confirm/i }));

      expect(await screen.findByTestId("send-amount-step")).toBeVisible();
      expect(screen.getByTestId("send-review-button")).not.toBeDisabled();
    });

    it("should show get-funds after confirming insufficient EVM custom fees", async () => {
      setMockTransaction(
        createMinimalEvmTransaction({
          amount: new BigNumber("10000000000000000"),
          recipient: VALID_EVM_RECIPIENT,
          maxPriorityFeePerGas: new BigNumber("2000000000"),
          maxFeePerGas: new BigNumber("10000000000"),
        }),
      );
      setMockStatusResolver((transaction: Transaction) => {
        const maxFeePerGas = "maxFeePerGas" in transaction ? transaction.maxFeePerGas : undefined;

        if (
          BigNumber.isBigNumber(maxFeePerGas) &&
          maxFeePerGas.gte(new BigNumber("50000000000000"))
        ) {
          return createResolvedStatus({ amount: new NotEnoughBalance() });
        }

        return createResolvedStatus();
      });

      const { user } = renderSendFlow(ethereumAccount);
      await navigateToAmountScreen(user);
      await openCustomFeesScreen(user);

      const feeInputs = await screen.findAllByRole("textbox");
      await user.clear(feeInputs[1]);
      await user.type(feeInputs[1], "50000");

      expect(screen.getByRole("button", { name: /confirm/i })).toBeDisabled();
      expect(screen.getByTestId("send-dialog-header")).toBeVisible();
      expect(screen.queryByTestId("send-amount-step")).not.toBeInTheDocument();
    });

    it("should apply bitcoin sat/vbyte custom fees on the happy path", async () => {
      resetSendFlowTestState("bitcoin");
      setMockTransaction(
        createMinimalBtcTransaction({
          amount: new BigNumber("1000"),
          recipient: VALID_BTC_RECIPIENT,
          feesStrategy: "custom",
          feePerByte: new BigNumber(20),
        }),
      );

      const { user } = renderSendFlow(bitcoinAccount);
      await navigateToAmountScreen(user, VALID_BTC_RECIPIENT);
      await openCustomFeesScreen(user);

      expect(await screen.findAllByRole("textbox")).toHaveLength(1);
      expect(screen.getByRole("button", { name: /confirm/i })).not.toBeDisabled();

      await user.click(screen.getByRole("button", { name: /confirm/i }));

      expect(await screen.findByTestId("send-amount-step")).toBeVisible();
      expect(screen.getByTestId("send-review-button")).not.toBeDisabled();
    });

    it("should show get-funds after confirming insufficient bitcoin sat/vbyte custom fees", async () => {
      resetSendFlowTestState("bitcoin");
      setMockTransaction(
        createMinimalBtcTransaction({
          amount: new BigNumber("1000"),
          recipient: VALID_BTC_RECIPIENT,
          feesStrategy: "custom",
          feePerByte: new BigNumber(20),
        }),
      );
      setMockStatusResolver((transaction: Transaction) => {
        const feePerByte = "feePerByte" in transaction ? transaction.feePerByte : undefined;

        if (BigNumber.isBigNumber(feePerByte) && feePerByte.gte(new BigNumber(5000))) {
          return createResolvedStatus({ amount: new NotEnoughBalance() });
        }

        return createResolvedStatus();
      });

      const { user } = renderSendFlow(bitcoinAccount);
      await navigateToAmountScreen(user, VALID_BTC_RECIPIENT);
      await openCustomFeesScreen(user);

      const [feePerByteInput] = await screen.findAllByRole("textbox");
      await user.clear(feePerByteInput);
      await user.type(feePerByteInput, "5000");
      await user.click(screen.getByRole("button", { name: /confirm/i }));

      expect(await screen.findByTestId("send-amount-step")).toBeVisible();
      expect(await screen.findByTestId("send-get-funds-button")).toBeVisible();
    });
  });

  describe("Coin control", () => {
    beforeEach(() => {
      resetSendFlowTestState("bitcoin");
    });

    it("should keep review available in coin control on the happy path", async () => {
      setMockTransaction(
        createMinimalBtcTransaction({
          amount: new BigNumber("1000"),
          recipient: VALID_BTC_RECIPIENT,
          utxoStrategy: {
            strategy: bitcoinPickingStrategy.MERGE_OUTPUTS,
            excludeUTXOs: [],
          },
        }),
      );
      setMockStatus(
        createResolvedStatus(
          {},
          {
            estimatedFees: new BigNumber(250),
            txOutputs: [{ isChange: true, value: new BigNumber(100) }],
          },
        ),
      );

      const { user } = renderSendFlow(bitcoinAccount);
      await navigateToAmountScreen(user, VALID_BTC_RECIPIENT);
      await openCoinControlScreen(user);

      expect(await screen.findByTestId("send-coin-control-footer")).toBeVisible();
      expect(screen.getByTestId("send-change-to-return-row")).toBeVisible();
      expect(screen.getByTestId("send-review-button")).not.toBeDisabled();
    });

    it("should show get-funds in coin control when the amount is insufficient", async () => {
      setMockTransaction(
        createMinimalBtcTransaction({
          amount: new BigNumber("150000000"),
          recipient: VALID_BTC_RECIPIENT,
          utxoStrategy: {
            strategy: bitcoinPickingStrategy.MERGE_OUTPUTS,
            excludeUTXOs: [],
          },
        }),
      );
      setMockStatus(
        createResolvedStatus(
          { amount: new NotEnoughBalance() },
          {
            estimatedFees: new BigNumber(250),
            txOutputs: [{ isChange: true, value: new BigNumber(0) }],
          },
        ),
      );

      const { user } = renderSendFlow(bitcoinAccount);
      await navigateToAmountScreen(user, VALID_BTC_RECIPIENT);
      await openCoinControlScreen(user);

      expect(await screen.findByTestId("send-coin-control-footer")).toBeVisible();
      expect(await screen.findByTestId("send-get-funds-button")).toBeVisible();
    });
  });

  describe("BalanceType step", () => {
    const balanceTypeConfig = {
      getOptions: jest.fn(() => [
        {
          id: "public",
          translationKey: "balanceType.transparent",
          balance: new BigNumber(1000),
          hasPendingBalance: false,
          icon: "check" as const,
        },
        {
          id: "private",
          translationKey: "balanceType.shielded",
          balance: new BigNumber(2000),
          hasPendingBalance: false,
          icon: "lock" as const,
        },
      ]),
      getSelectedOptionId: jest.fn((transaction: unknown) => {
        if (typeof transaction !== "object" || transaction === null || !("sender" in transaction)) {
          return null;
        }
        const sender = transaction.sender;
        return typeof sender === "string" ? sender : null;
      }),
      buildSelectionPatch: jest.fn((id: string) => ({ sender: id })),
      getSelfTransferTarget: jest.fn(() => null),
      buildSelfTransferPatch: jest.fn(() => ({})),
      getSelectableBalance: jest.fn(({ optionId }: { optionId: string }) =>
        optionId === "private" ? new BigNumber(2000) : new BigNumber(1000),
      ),
    };

    beforeEach(() => {
      resetSendFlowTestState("evm");
      setMockBalanceTypeConfig(balanceTypeConfig);
    });

    it("should show the balance-type screen as the first step when the currency has a balance type config", async () => {
      renderSendFlow(ethereumAccount);

      expect(await screen.findByTestId("balance-type-screen")).toBeVisible();
      expect(screen.queryByTestId("send-recipient-input")).not.toBeInTheDocument();
    });

    it("should navigate to the recipient screen after the user selects a pool", async () => {
      const { user } = renderSendFlow(ethereumAccount);
      await screen.findByTestId("balance-type-screen");

      await user.click(screen.getByTestId("balance-type-public"));

      expect(await screen.findByTestId("send-recipient-input")).toBeVisible();
      expect(screen.queryByTestId("balance-type-screen")).not.toBeInTheDocument();
    });

    it("should skip the balance-type step and start at recipient when there is no balance type config", async () => {
      setMockBalanceTypeConfig(null);
      renderSendFlow(ethereumAccount);

      expect(await screen.findByTestId("send-recipient-input")).toBeVisible();
      expect(screen.queryByTestId("balance-type-screen")).not.toBeInTheDocument();
    });

    it("should clear the recipient when the user goes back and selects a different pool", async () => {
      const { user } = renderSendFlow(ethereumAccount);
      await screen.findByTestId("balance-type-screen");
      await user.click(screen.getByTestId("balance-type-public"));

      await navigateToAmountScreen(user, VALID_EVM_RECIPIENT);

      await user.click(screen.getByRole("button", { name: /back/i }));
      expect(await screen.findByTestId("send-recipient-input")).toBeVisible();
      expect(screen.getByTestId("send-recipient-input")).toHaveValue(VALID_EVM_RECIPIENT);

      await user.click(screen.getByRole("button", { name: /back/i }));
      expect(await screen.findByTestId("balance-type-screen")).toBeVisible();

      await user.click(screen.getByTestId("balance-type-private"));

      expect(await screen.findByTestId("send-recipient-input")).toBeVisible();
      expect(screen.getByTestId("send-recipient-input")).toHaveValue("");
    });
  });

  describe("Sponsored send (TRON Tronify)", () => {
    // The rent is paid from this USDT sub-account; without it the sponsored option is unaffordable.
    const usdtAccount = createMockTronUsdtAccount({
      parentId: "mock-tron-account-id",
      balance: new BigNumber(10_000_000),
      spendableBalance: new BigNumber(10_000_000),
    });
    const tronAccount = createTronAccount({ subAccounts: [usdtAccount] });
    const rawDataHex = "0a02abcd";
    const combinedTxASignature = "0008" + rawDataHex + "SIGA";
    const rentOrder = {
      orderId: "order-1",
      transaction: {
        visible: true,
        txID: "tx-a-id",
        raw_data: {},
        raw_data_hex: rawDataHex,
      },
      payCoinCode: "USDT",
      payCoinAmt: "3.2",
      paymentExpiresAt: Date.now() + 6 * 60_000,
      delivery: RENT_TERMS,
    };
    const RENT_PAYMENT = { asset: TRON_USDT_FEE_ASSET, amount: 3_200_000n };

    beforeEach(() => {
      resetSendFlowTestState("tron");
      setMockTransaction(
        createMinimalTronTransaction({
          amount: new BigNumber("1000000"),
          recipient: VALID_TRON_RECIPIENT,
        }),
      );
    });

    // Fake timers for the whole test: SponsoredPolling's setInterval stops act() settling under real
    // timers, and switching mid-test breaks other microtask chains.
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      resetRentsForTests();
      jest.useRealTimers();
    });

    it("discloses the provider and prices each fee option in its own currency", async () => {
      mockTronifySeam();

      renderSendFlow(tronAccount, {}, [], { flags: { gasSponsorship: { enabled: true } } });
      const user = setupFakeTimersUser();

      await navigateToAmountScreen(user, VALID_TRON_RECIPIENT);
      await user.click(await screen.findByTestId("send-fee-payment-entry"));

      expect(
        await screen.findByText(
          /^Tronify is a third-party energy provider that helps you save on transaction fees\./,
        ),
      ).toBeVisible();
      // Both fees come from one quote, so they render together once it resolves.
      expect(await screen.findByTestId("send-fee-payment-option-standard-fee")).toHaveTextContent(
        "6.43 TRX",
      );
      expect(screen.getByTestId("send-fee-payment-option-tronify-fee")).toHaveTextContent(
        "3.2 USDT",
      );
      expect(screen.getByTestId("send-fee-payment-option-tronify")).toHaveTextContent(
        "Pay in USDT",
      );
      expect(screen.getByTestId("send-fee-payment-option-standard")).toHaveTextContent(
        "Pay in TRX",
      );

      await user.click(screen.getByTestId("send-fee-payment-option-tronify"));
      await user.click(screen.getByTestId("send-fee-payment-confirm"));

      // Selecting updates the transaction, so the intent and quote reload before the fee settles.
      await waitFor(() =>
        expect(screen.getByTestId("send-sponsored-fee-value")).toHaveTextContent("3.2 USDT"),
      );
      expect(screen.queryByTestId("send-sponsored-fee-original-value")).toBeNull();
      expect(screen.getByTestId("send-fee-payment-entry")).toHaveTextContent("3.2 USDT");
      expect(screen.queryByTestId("send-sponsored-fee-nudge")).toBeNull();
      expect(screen.queryByTestId("send-sponsored-fee-saved-badge")).toBeNull();
    });

    describe("eligibility", () => {
      const feesRow = () => screen.getByTestId("send-network-fees-row");

      it("allowed: offers Tronify as before, with no spinner", async () => {
        mockTronifySeam({ checkEligibility: jest.fn().mockResolvedValue("allowed") });

        renderSendFlow(tronAccount, {}, [], { flags: { gasSponsorship: { enabled: true } } });
        const user = setupFakeTimersUser();
        await navigateToAmountScreen(user, VALID_TRON_RECIPIENT);

        expect(await screen.findByTestId("send-fee-payment-entry")).toBeVisible();
        // Without countervalues, no saving can be claimed.
        expect(screen.queryByTestId("send-sponsored-fee-nudge")).toBeNull();
        expect(screen.queryByTestId("send-network-fees-spinner")).toBeNull();
      });

      it("pending: spins on the network fees, keeps the menu shut and requests no quote", async () => {
        const estimateSponsoredFeeQuote = jest.fn();
        mockTronifySeam({
          checkEligibility: jest.fn(() => new Promise<"allowed">(() => {})),
          estimateSponsoredFeeQuote,
        });

        renderSendFlow(tronAccount, {}, [], { flags: { gasSponsorship: { enabled: true } } });
        const user = setupFakeTimersUser();
        await navigateToAmountScreen(user, VALID_TRON_RECIPIENT);

        expect(await screen.findByTestId("send-network-fees-spinner")).toBeVisible();
        expect(screen.queryByTestId("send-network-fees-menu-trigger")).toBeNull();
        expect(screen.queryByTestId("send-fee-payment-entry")).toBeNull();
        expect(within(feesRow()).queryByRole("button")).toBeNull();
        expect(screen.queryByTestId("send-sponsored-fee-nudge")).toBeNull();
        expect(estimateSponsoredFeeQuote).not.toHaveBeenCalled();
      });

      it("not applicable (TRX): no check, no spinner and no Tronify offer, like a plain send", async () => {
        const checkEligibility = jest.fn();
        const estimateSponsoredFeeQuote = jest.fn();
        const paysFeeIn = jest.fn().mockReturnValue(false);
        mockTronifySeam({ checkEligibility, estimateSponsoredFeeQuote, paysFeeIn });

        renderSendFlow(tronAccount, {}, [], { flags: { gasSponsorship: { enabled: true } } });
        const user = setupFakeTimersUser();
        await navigateToAmountScreen(user, VALID_TRON_RECIPIENT);

        await waitFor(() => expect(paysFeeIn).toHaveBeenCalled());
        await waitFor(() => expect(screen.queryByTestId("send-network-fees-spinner")).toBeNull());
        expect(feesRow()).toHaveTextContent(/Network fees.*TRX/);
        expect(screen.queryByTestId("send-sponsored-fee-nudge")).toBeNull();
        expect(screen.queryByTestId("send-fee-payment-entry")).toBeNull();
        expect(checkEligibility).not.toHaveBeenCalled();
        expect(estimateSponsoredFeeQuote).not.toHaveBeenCalled();
      });

      it.each([
        ["blocked", () => jest.fn().mockResolvedValue("blocked")],
        ["a failed check", () => jest.fn().mockRejectedValue(new Error("timeout"))],
      ])("%s: no Tronify option or nudge, and the row is not clickable", async (_name, check) => {
        const estimateSponsoredFeeQuote = jest.fn();
        const checkEligibility = check();
        mockTronifySeam({ checkEligibility, estimateSponsoredFeeQuote });

        renderSendFlow(tronAccount, {}, [], { flags: { gasSponsorship: { enabled: true } } });
        const user = setupFakeTimersUser();
        await navigateToAmountScreen(user, VALID_TRON_RECIPIENT);

        // The spinner is absent before the seam loads too, so wait for the check itself to run.
        await waitFor(() => expect(checkEligibility).toHaveBeenCalled());
        await waitFor(() => expect(screen.queryByTestId("send-network-fees-spinner")).toBeNull());
        expect(screen.queryByTestId("send-sponsored-fee-nudge")).toBeNull();
        expect(screen.queryByTestId("send-fee-payment-entry")).toBeNull();
        expect(screen.queryByTestId("send-network-fees-menu-trigger")).toBeNull();
        expect(within(feesRow()).queryByRole("button")).toBeNull();
        expect(feesRow()).toHaveTextContent(/Network fees.*TRX/);
        expect(estimateSponsoredFeeQuote).not.toHaveBeenCalled();
      });
    });

    it("holds back the Tronify offer and says why while a paid rent is still arriving", async () => {
      const readRentDelivery = jest.fn().mockResolvedValue(RENT_PAID_ONLY);
      const readRentSettlement = jest.fn().mockResolvedValue("open");
      const estimateSponsoredFeeQuote = jest.fn().mockResolvedValue({
        feeAsset: TRON_USDT_FEE_ASSET,
        value: 3_200_000n,
        originalValue: 6_430_000n,
        networkFees: { rentPayment: 0n, transfer: 0n },
        topUp: NO_TOP_UP,
      });
      mockTronifySeam({ estimateSponsoredFeeQuote, readRentDelivery, readRentSettlement });
      // Left behind by an earlier Send of this account that paid its rent and was closed.
      holdRent({
        mainAccountId: tronAccount.id,
        rent: RENT,
        energyNeeded: 1_000n,
        transfer: null,
      });
      markRentSubmitted(RENT.paymentTxId);
      // A USDT send: the landed rent lowers its fee, unlike a TRX send's.
      setMockTransaction(
        createMinimalTronTransaction({
          amount: new BigNumber("1000000"),
          recipient: VALID_TRON_RECIPIENT,
          subAccountId: usdtAccount.id,
        }),
      );

      renderSendFlow(usdtAccount, { parentAccount: tronAccount }, [], {
        flags: { gasSponsorship: { enabled: true } },
      });
      const user = setupFakeTimersUser();
      await navigateToAmountScreen(user, VALID_TRON_RECIPIENT);

      expect(await screen.findByTestId("send-sponsored-rent-arriving")).toHaveTextContent(
        "Your energy rental is still on its way. Network fees will update once it arrives.",
      );
      // Long enough for the seam to resolve and the quote to load, were the offer not held back.
      await act(async () => {
        await jest.advanceTimersByTimeAsync(5_000);
      });
      expect(estimateSponsoredFeeQuote).not.toHaveBeenCalled();
      expect(screen.queryByTestId("send-sponsored-fee-nudge")).toBeNull();
      expect(screen.queryByTestId("send-fee-payment-entry")).toBeNull();

      readRentDelivery.mockResolvedValue(RENT_DELIVERED);
      readRentSettlement.mockResolvedValue("settled");
      await act(async () => {
        await jest.advanceTimersByTimeAsync(RENT_HOLD_REFRESH_INTERVAL_MS);
      });

      await waitFor(() => expect(screen.queryByTestId("send-sponsored-rent-arriving")).toBeNull());
      expect(await screen.findByTestId("send-fee-payment-entry")).toBeVisible();
      expect(estimateSponsoredFeeQuote).toHaveBeenCalled();
    });

    it("runs the sponsored happy path: rent signature -> polling -> transfer signature -> confirmation", async () => {
      mockTronifySeam();

      renderSendFlow(tronAccount, {}, [], { flags: { gasSponsorship: { enabled: true } } });
      const user = setupFakeTimersUser();

      await navigateToRentSignature(user);
      expect(mockSponsoredOrchestrationActions.craftRent).toHaveBeenCalledTimes(1);
      expect(screen.getAllByText("Step 1 of 2")).toHaveLength(2);
      expect(screen.getByTestId("send-sponsored-rent-signature-terms")).toHaveTextContent(
        "By signing this transaction, you agree to Tronify's Terms and Conditions.",
      );

      // TX-A: DeviceAction reads the mocked result on mount, so set it before pushing the order.
      setMockDeviceActionResult({
        signedOperation: { signature: combinedTxASignature },
        device: {},
      });
      await act(async () => {
        setMockOrchestrationState({
          order: rentOrder,
          toSign: rawDataHex,
          paymentTxId: "tx-a-id",
          rentPayment: RENT_PAYMENT,
        });
      });

      expect(mockSponsoredOrchestrationActions.startRentPayment).toHaveBeenCalledWith(
        combinedTxASignature,
        "tx-a-id",
      );
      const rentSignature = screen.getByTestId("send-sponsored-rent-signature");
      expect(rentSignature).not.toHaveTextContent("Energy rental - Tronify");
      expect(rentSignature).not.toHaveTextContent("Rental fee");
      expect(rentSignature).not.toHaveTextContent("3.2 USDT");

      await act(async () => {
        setMockOrchestrationState({ phase: SPONSORED_PHASE.POLLING, paymentTxId: "tx-a-id" });
      });
      expect(await screen.findByTestId("send-sponsored-polling")).toBeVisible();

      // TX-C: replace TX-A's result before SIGNATURE mounts its own DeviceAction.
      setMockDeviceActionResult({ signedOperation: { signature: "tx-c-signature" }, device: {} });
      await act(async () => {
        setMockOrchestrationState({ phase: SPONSORED_PHASE.TRANSFER, energyDelivered: true });
      });

      expect(await screen.findByTestId("send-confirmation-step")).toBeVisible();
      expect(screen.getByTestId("send-confirmation-success-content")).toBeVisible();

      // The real orchestration reaches DONE through onTransferSuccess, which this suite mocks.
      await act(async () => {
        setMockOrchestrationState({ phase: SPONSORED_PHASE.DONE });
      });

      expect(track).toHaveBeenCalledWith(
        "button_clicked",
        expect.objectContaining({ button: "confirm", fee_option: "tronify" }),
      );
      expect(sponsoredEvents()).toEqual([
        {
          event: "gas_sponsorship_order_created",
          properties: expect.objectContaining({
            provider: "tronify",
            fee_option: "tronify",
            fee_option_origin: "user",
            order_status: "created",
            fee_amount: 3.2,
            fee_currency: "USDT",
            flow_session_id: expect.any(String),
          }),
        },
        {
          event: "gas_sponsorship_energy_delivered",
          properties: expect.objectContaining({ order_status: "delivered", fee_option: "tronify" }),
        },
        {
          event: "gas_sponsorship_send_success",
          properties: expect.objectContaining({ order_status: "delivered", fee_option: "tronify" }),
        },
      ]);
    });

    describe("with the TRX option listed", () => {
      it("offers both Tronify options next to Regular, each paid in its own currency", async () => {
        mockTronifySeamWithTrx();

        renderSendFlow(tronAccount, {}, [], { flags: { gasSponsorship: { enabled: true } } });
        const user = setupFakeTimersUser();

        await navigateToAmountScreen(user, VALID_TRON_RECIPIENT);
        await user.click(await screen.findByTestId("send-fee-payment-entry"));

        const rows = await screen.findAllByTestId(/^send-fee-payment-option-[^-]+(-trx)?$/);
        expect(rows.map(row => row.dataset.testid)).toEqual([
          "send-fee-payment-option-tronify",
          "send-fee-payment-option-tronify-trx",
          "send-fee-payment-option-standard",
        ]);
        expect(screen.getByTestId("send-fee-payment-option-tronify")).toHaveTextContent(
          "Pay in USDT",
        );
        expect(screen.getByTestId("send-fee-payment-option-tronify-trx")).toHaveTextContent(
          "Pay in TRX",
        );
        // The rent and the TRX the rent payment and the transfer still burn.
        expect(
          await screen.findByTestId("send-fee-payment-option-tronify-trx-fee"),
        ).toHaveTextContent("2.4 TRX");
      });

      it("rents with the TRX option and reports it on every funnel event", async () => {
        mockTronifySeamWithTrx();
        const { broadcast, resolve: resolveBroadcast } = deferBroadcast();

        const { store } = renderSendFlow(tronAccount, {}, [], {
          flags: { gasSponsorship: { enabled: true } },
        });
        const user = setupFakeTimersUser();

        await navigateToRentSignature(user, "tronify-trx");
        expect(mockSponsoredOrchestrationActions.craftRent).toHaveBeenCalledWith(
          expect.objectContaining({ feeOptionId: "tronify-trx", asset: TRX_FEE_ASSET }),
        );

        setMockDeviceActionResult({
          signedOperation: { signature: combinedTxASignature },
          device: {},
        });
        await act(async () => {
          setMockOrchestrationState({
            order: { ...rentOrder, payCoinCode: "TRX", payCoinAmt: "2" },
            toSign: rawDataHex,
            paymentTxId: "tx-a-id",
            rentPayment: { asset: TRX_FEE_ASSET, amount: 2_000_000n },
            boundOffer: TRX_APPROVED_OFFER,
          });
        });
        await act(async () => {
          setMockOrchestrationState({ phase: SPONSORED_PHASE.POLLING, paymentTxId: "tx-a-id" });
        });
        setMockDeviceActionResult({ signedOperation: { signature: "tx-c-signature" }, device: {} });
        await act(async () => {
          setMockOrchestrationState({ phase: SPONSORED_PHASE.TRANSFER, energyDelivered: true });
        });
        await waitFor(() => expect(broadcast).toHaveBeenCalled());
        await act(async () =>
          resolveBroadcast({
            id: "tx-c",
            hash: "tx-c-hash",
            type: "FEES",
            value: new BigNumber(6_430_000),
            fee: new BigNumber(6_430_000),
            senders: [],
            recipients: [],
            accountId: tronAccount.id,
            date: new Date(),
            blockHeight: null,
            blockHash: null,
            extra: {},
            transactionRaw: { family: "tron", sponsored: true, sponsoredBurn: "132000" },
          } as unknown as Operation),
        );
        expect(await screen.findByTestId("send-confirmation-step")).toBeVisible();
        const sender = store
          .getState()
          .accounts.find((account: { id: string }) => account.id === tronAccount.id);
        expect(sender?.pendingOperations).toHaveLength(1);
        expect(getPendingNativeSpent(sender?.pendingOperations ?? []).toString()).toBe("132000");
        await act(async () => {
          setMockOrchestrationState({ phase: SPONSORED_PHASE.DONE });
        });

        expect(sponsoredEvents()).toEqual([
          {
            event: "gas_sponsorship_order_created",
            properties: expect.objectContaining({
              provider: "tronify",
              fee_option: "tronify-trx",
              fee_option_origin: "user",
              fee_amount: 2,
              fee_currency: "TRX",
            }),
          },
          {
            event: "gas_sponsorship_energy_delivered",
            properties: expect.objectContaining({ provider: "tronify", fee_option: "tronify-trx" }),
          },
          {
            event: "gas_sponsorship_send_success",
            properties: expect.objectContaining({ provider: "tronify", fee_option: "tronify-trx" }),
          },
        ]);
      });
    });

    it("offers a retry when the rent payment is refused on the device, and re-signs it on retry", async () => {
      mockTronifySeam();

      renderSendFlow(tronAccount, {}, [], { flags: { gasSponsorship: { enabled: true } } });
      const user = setupFakeTimersUser();

      await navigateToRentSignature(user);

      setMockDeviceActionResult({
        transactionSignError: Object.assign(new Error("refused"), {
          name: "TransactionRefusedOnDevice",
        }),
      });
      await act(async () => {
        setMockOrchestrationState({ order: rentOrder, toSign: rawDataHex, paymentTxId: "tx-a-id" });
      });

      const retryButton = await screen.findByRole("button", { name: /retry/i });
      expect(screen.getByTestId("send-sponsored-rent-signature-cancel")).toBeVisible();
      expect(mockSponsoredOrchestrationActions.startRentPayment).not.toHaveBeenCalled();

      setMockDeviceActionResult({
        signedOperation: { signature: combinedTxASignature },
        device: {},
      });
      await user.click(retryButton);

      expect(mockSponsoredOrchestrationActions.startRentPayment).toHaveBeenCalledWith(
        combinedTxASignature,
        "tx-a-id",
      );
    });

    it("lands on SPONSORED_FAILURE with the delivery-failed copy and retry/cancel when energy delivery times out", async () => {
      mockTronifySeam();

      renderSendFlow(tronAccount, {}, [], { flags: { gasSponsorship: { enabled: true } } });
      const user = setupFakeTimersUser();

      await navigateToRentSignature(user);
      expect(mockSponsoredOrchestrationActions.craftRent).toHaveBeenCalledTimes(1);

      setMockDeviceActionResult({
        signedOperation: { signature: combinedTxASignature },
        device: {},
      });
      await act(async () => {
        setMockOrchestrationState({ order: rentOrder, toSign: rawDataHex, paymentTxId: "tx-a-id" });
      });
      expect(mockSponsoredOrchestrationActions.startRentPayment).toHaveBeenCalledWith(
        combinedTxASignature,
        "tx-a-id",
      );

      await act(async () => {
        setMockOrchestrationState({ phase: SPONSORED_PHASE.POLLING, paymentTxId: "tx-a-id" });
      });
      expect(await screen.findByTestId("send-sponsored-polling")).toBeVisible();

      await act(async () => {
        setMockOrchestrationState({
          phase: SPONSORED_PHASE.FAILED,
          failureKind: SPONSORED_FAILURE_KIND.DELIVERY_FAILED,
          failureError: new SponsoredDeliveryTimeoutError(),
        });
      });

      expect(await screen.findByTestId("send-sponsored-failure")).toBeVisible();
      expect(screen.getByTestId("send-sponsored-failure-retry")).toBeVisible();
      expect(screen.getByTestId("send-sponsored-failure-cancel")).toBeVisible();
      expect(screen.getByText(/We couldn't confirm that the energy arrived/)).toBeVisible();

      expect(sponsoredEvents().at(-1)).toEqual({
        event: "gas_sponsorship_send_failed",
        properties: expect.objectContaining({
          order_status: "submitted",
          failure_kind: SPONSORED_FAILURE_KIND.DELIVERY_FAILED,
          error_name: "SponsoredDeliveryTimeoutError",
        }),
      });
    });

    it("shows the short-balance copy when the on-chain balance check refuses the rent", async () => {
      mockTronifySeam();

      renderSendFlow(tronAccount, {}, [], { flags: { gasSponsorship: { enabled: true } } });
      const user = setupFakeTimersUser();

      await navigateToRentSignature(user);

      await act(async () => {
        setMockOrchestrationState({
          phase: SPONSORED_PHASE.FAILED,
          failureKind: SPONSORED_FAILURE_KIND.RENT_PAYMENT,
          failureError: new Error("not enough USDT"),
          rentOrderRejection: { reason: "insufficientBalance" },
        });
      });

      expect(await screen.findByTestId("send-sponsored-failure")).toBeVisible();
      expect(
        screen.getByText(
          /You don't have enough USDT to cover the amount and the Tronify energy rental fee/,
        ),
      ).toBeVisible();
    });

    it("shows the new price when the rent went up, and retries once the user accepts it", async () => {
      mockTronifySeam();

      renderSendFlow(tronAccount, {}, [], { flags: { gasSponsorship: { enabled: true } } });
      const user = setupFakeTimersUser();

      await navigateToRentSignature(user);

      await act(async () => {
        setMockOrchestrationState({
          phase: SPONSORED_PHASE.FAILED,
          failureKind: SPONSORED_FAILURE_KIND.RENT_PAYMENT,
          failureError: new Error("too dear"),
          rentOrderRejection: {
            reason: "priceAboveApproved",
            offered: { asset: TRON_USDT_FEE_ASSET, amount: 3_500_000n },
          },
        });
      });

      expect(await screen.findByTestId("send-sponsored-failure")).toBeVisible();
      expect(screen.getByText(/The energy rental price went up to 3\.5\sUSDT/)).toBeVisible();
      const acceptButton = screen.getByTestId("send-sponsored-failure-retry");
      expect(acceptButton).toHaveTextContent("Accept new price");

      await user.click(acceptButton);

      expect(mockSponsoredOrchestrationActions.retry).toHaveBeenCalledTimes(1);
    });

    it("goes back to Amount to start again once the payment failed on-chain", async () => {
      mockTronifySeam();

      renderSendFlow(tronAccount, {}, [], { flags: { gasSponsorship: { enabled: true } } });
      const user = setupFakeTimersUser();

      await navigateToRentSignature(user);

      await act(async () => {
        setMockOrchestrationState({
          phase: SPONSORED_PHASE.FAILED,
          failureKind: SPONSORED_FAILURE_KIND.PAYMENT_FAILED,
          paymentTxId: "tx-a-id",
        });
      });

      expect(
        await screen.findByText(/Your payment to Tronify didn't go through \(tx-a-id\)/),
      ).toBeVisible();
      const startAgain = screen.getByTestId("send-sponsored-failure-retry");
      expect(startAgain).toHaveTextContent("Start again");
      mockSponsoredOrchestrationActions.retry.mockImplementationOnce(() =>
        setMockOrchestrationState({ phase: SPONSORED_PHASE.IDLE, failureKind: null }),
      );

      await user.click(startAgain);

      expect(await screen.findByTestId("send-amount-step")).toBeVisible();
      expect(mockSponsoredOrchestrationActions.craftRent).toHaveBeenCalledTimes(1);
    });

    it("explains a transfer that was withheld from the device", async () => {
      mockTronifySeam();
      const withheld = new SponsoredTransferBlockedError("fee");
      mockSponsoredOrchestrationActions.onTransferError.mockImplementationOnce(() =>
        setMockOrchestrationState({
          phase: SPONSORED_PHASE.FAILED,
          failureKind: SPONSORED_FAILURE_KIND.TRANSFER_BLOCKED,
          transferBlock: "fee",
        }),
      );

      renderSendFlow(tronAccount, {}, [], { flags: { gasSponsorship: { enabled: true } } });
      const user = setupFakeTimersUser();

      await navigateToRentSignature(user);
      setMockDeviceActionResult({ transactionSignError: withheld });
      await act(async () => {
        setMockOrchestrationState({ phase: SPONSORED_PHASE.TRANSFER, paymentTxId: "tx-a-id" });
      });

      expect(
        await screen.findByText(
          /Your transfer wasn't sent because its network fee is now higher than the one you approved/,
        ),
      ).toBeVisible();
      expect(mockSponsoredOrchestrationActions.onTransferError).toHaveBeenCalledWith(
        withheld,
        "tx-a-id",
      );
      expect(screen.getByTestId("send-sponsored-failure-retry")).toHaveTextContent("Check again");
    });

    it("shows TRX amounts when a rent paid in TRX fails", async () => {
      mockTronifySeamWithTrx();

      renderSendFlow(tronAccount, {}, [], { flags: { gasSponsorship: { enabled: true } } });
      const user = setupFakeTimersUser();

      await navigateToRentSignature(user, "tronify-trx");
      await act(async () => {
        setMockOrchestrationState({
          phase: SPONSORED_PHASE.FAILED,
          failureKind: SPONSORED_FAILURE_KIND.RENT_PAYMENT,
          failureError: new Error("too dear"),
          boundOffer: TRX_APPROVED_OFFER,
          rentOrderRejection: {
            reason: "priceAboveApproved",
            offered: { asset: TRX_FEE_ASSET, amount: 2_500_000n },
          },
        });
      });

      const failure = await screen.findByTestId("send-sponsored-failure");
      expect(failure).toHaveTextContent(/The energy rental price went up to 2\.5\sTRX/);
      expect(failure).not.toHaveTextContent("USDT");

      await act(async () => {
        setMockOrchestrationState({ rentOrderRejection: { reason: "insufficientBalance" } });
      });

      expect(failure).toHaveTextContent(
        "You don't have enough TRX to pay the network fees with Tronify.",
      );
      expect(failure).not.toHaveTextContent("USDT");
    });

    describe("the fee picker", () => {
      const FLAGS = { gasSponsorship: { enabled: true } };
      const rowIds = () =>
        screen
          .getAllByTestId(/^send-fee-payment-option-(tronify|tronify-trx|standard)$/)
          .map(row => row.dataset.testid?.replace("send-fee-payment-option-", ""));

      async function renderAmount(account = tronAccount) {
        renderSendFlow(account, {}, [], { flags: FLAGS, initialCountervalues: DOLLAR_RATES });
        const user = setupFakeTimersUser();
        await navigateToAmountScreen(user, VALID_TRON_RECIPIENT);
        return user;
      }

      async function openPicker(account = tronAccount) {
        const user = await renderAmount(account);
        await user.click(await screen.findByTestId("send-fee-payment-entry"));
        expect(await screen.findByTestId("send-fee-payment-options")).toBeVisible();
        return user;
      }

      async function commit(user: ReturnType<typeof setupFakeTimersUser>, id: string) {
        await user.click(screen.getByTestId(`send-fee-payment-option-${id}`));
        await user.click(screen.getByTestId("send-fee-payment-confirm"));
        expect(await screen.findByTestId("send-amount-step")).toBeVisible();
      }

      it("compares the three options, striking the Regular fee on the cheaper ones", async () => {
        mockTronifySeamWithTrx();
        await openPicker();

        expect(screen.getByRole("dialog", { name: "Select fees payment" })).toBeVisible();
        expect(
          await screen.findByTestId("send-fee-payment-option-tronify-original-fee"),
        ).toHaveTextContent("$6.43");
        expect(rowIds()).toEqual(["tronify", "tronify-trx", "standard"]);
        expect(screen.getByTestId("send-fee-payment-option-tronify-fee")).toHaveTextContent(
          "$3.203.2 USDT",
        );
        expect(
          screen.getByTestId("send-fee-payment-option-tronify-trx-original-fee"),
        ).toHaveTextContent("$6.43");
        expect(screen.getByTestId("send-fee-payment-option-tronify-trx-fee")).toHaveTextContent(
          "$2.402.4 TRX",
        );
        expect(screen.getByTestId("send-fee-payment-option-standard-fee")).toHaveTextContent(
          "$6.436.43 TRX",
        );
        expect(screen.queryByTestId("send-fee-payment-option-standard-original-fee")).toBeNull();
      });

      it.each([
        ["tronify-trx", ["tronify", "standard"]],
        ["tronify", ["tronify-trx", "standard"]],
      ])("hides only %s when its quote fails", async (failing, expectedRows) => {
        mockTronifySeamWithTrx();
        const { getSponsoredCoinApi } = jest.requireMock<{
          getSponsoredCoinApi: () => Promise<SponsoredCoinApi>;
        }>("@ledgerhq/live-common/bridge/generic-coin-framework/sponsored");
        const seam = await getSponsoredCoinApi();
        const quoteOf = seam.estimateSponsoredFeeQuote;
        seam.estimateSponsoredFeeQuote = jest.fn((intent, id) =>
          id === failing ? Promise.reject(new Error("no price")) : quoteOf(intent, id),
        );
        await openPicker();

        await waitFor(() => expect(rowIds()).toEqual(expectedRows));
      });

      it("offers no picker when the account's own resources cover the send", async () => {
        const estimateSponsoredFeeQuote = jest.fn();
        mockTronifySeam({
          listFeeOptions: jest
            .fn()
            .mockResolvedValue([{ id: "standard", feeAsset: { type: "native" } }]),
          estimateSponsoredFeeQuote,
        });
        await renderAmount();

        await waitFor(() => expect(screen.getByTestId("send-review-button")).toBeEnabled());
        expect(screen.queryByTestId("send-fee-payment-entry")).toBeNull();
        expect(estimateSponsoredFeeQuote).not.toHaveBeenCalled();
      });

      it("shows the resources the selected option uses, each with its explanation", async () => {
        setMockTransaction(
          createMinimalTronTransaction({
            amount: new BigNumber("1000000"),
            recipient: VALID_TRON_RECIPIENT,
            feeParameters: {
              energyEstimated: true,
              energyFromAccount: "1200",
              bandwidthFromAccount: "345",
            },
          }),
        );
        mockTronifySeamWithTrx({
          estimateSponsoredFeeQuote: jest.fn().mockResolvedValue({
            feeAsset: TRX_FEE_ASSET,
            value: 2_000_000n,
            originalValue: 6_430_000n,
            networkFees: { rentPayment: 268_000n, transfer: 132_000n },
            topUp: NO_TOP_UP,
            resources: { energyFromAccount: "0", bandwidthFromAccount: "600" },
          }),
        });
        const user = await openPicker();

        expect(screen.getByTestId("send-fee-payment-option-standard-resources")).toHaveTextContent(
          "Bandwidth345Energy1,200",
        );

        await user.click(screen.getByTestId("send-fee-payment-option-tronify-trx"));

        expect(
          screen.getByTestId("send-fee-payment-option-tronify-trx-resources"),
        ).toHaveTextContent("Bandwidth600Energy0");
        expect(screen.queryByTestId("send-fee-payment-option-standard-resources")).toBeNull();

        await user.hover(screen.getByTestId("send-fee-payment-resource-bandwidth-info"));
        await waitFor(() =>
          expect(screen.getByRole("tooltip")).toHaveTextContent(
            "Bandwidth covers the data size of a transaction on TRON. This is the part of your own Bandwidth used for this transaction, before the rest is covered by the selected option.",
          ),
        );
        await user.hover(screen.getByTestId("send-fee-payment-resource-energy-info"));
        await waitFor(() =>
          expect(screen.getByRole("tooltip")).toHaveTextContent(
            "Energy powers smart contract execution on TRON, like a USDT transfer. This is the part of your own Energy used for this transaction, before the rest is covered by the selected option.",
          ),
        );
      });

      it("opens the Tronify help article from Learn more", async () => {
        mockTronifySeamWithTrx();
        const user = await openPicker();

        await user.click(screen.getByTestId("send-fee-payment-learn-more"));

        expect(openURL).toHaveBeenCalledWith("https://support.ledger.com/article/Tronify");
      });

      it("nudges on Regular, then shows each picked option's fee and what it saved", async () => {
        mockTronifySeamWithTrx();
        setMockStatus(createResolvedStatus({}, { estimatedFees: new BigNumber(6_430_000) }));
        const user = await renderAmount();

        expect(await screen.findByTestId("send-sponsored-fee-nudge")).toHaveTextContent(
          "You could save $4.03 with Tronify",
        );

        await user.click(screen.getByTestId("send-fee-payment-entry"));
        await commit(user, "tronify-trx");
        await waitFor(() =>
          expect(screen.getByTestId("send-sponsored-fee-value")).toHaveTextContent("$2.40"),
        );
        expect(screen.getByTestId("send-sponsored-fee-secondary-value")).toHaveTextContent(
          "2.4 TRX",
        );
        expect(screen.getByTestId("send-sponsored-fee-saved-badge")).toHaveTextContent(
          "$4.03 saved with Tronify",
        );

        await user.click(screen.getByTestId("send-fee-payment-entry"));
        await commit(user, "tronify");
        await waitFor(() =>
          expect(screen.getByTestId("send-sponsored-fee-value")).toHaveTextContent("$3.20"),
        );
        expect(screen.getByTestId("send-sponsored-fee-secondary-value")).toHaveTextContent(
          "3.2 USDT",
        );
        expect(screen.getByTestId("send-sponsored-fee-saved-badge")).toHaveTextContent(
          "$3.23 saved with Tronify",
        );
      });

      it("opens without a savings badge when Tronify is dearer than Regular", async () => {
        mockTronifySeam({
          estimateSponsoredFeeQuote: jest.fn().mockResolvedValue({
            feeAsset: TRON_USDT_FEE_ASSET,
            value: 7_000_000n,
            originalValue: 6_430_000n,
            networkFees: { rentPayment: 0n, transfer: 0n },
            topUp: NO_TOP_UP,
          }),
        });
        setMockStatus(createResolvedStatus({}, { estimatedFees: new BigNumber(6_430_000) }));
        const user = await openPicker();

        expect(await screen.findByTestId("send-fee-payment-option-tronify-fee")).toHaveTextContent(
          "$7.00",
        );
        expect(screen.queryByTestId("send-fee-payment-option-tronify-original-fee")).toBeNull();
        await commit(user, "tronify");

        await waitFor(() =>
          expect(screen.getByTestId("send-sponsored-fee-value")).toHaveTextContent("$7.00"),
        );
        expect(screen.queryByTestId("send-sponsored-fee-saved-badge")).toBeNull();
        expect(screen.queryByTestId("send-sponsored-fee-nudge")).toBeNull();
      });

      it("disables Tronify TRX with its note when the account can't pay its TRX", async () => {
        mockTronifySeamWithTrx();
        const user = await openPicker(
          createTronAccount({
            balance: new BigNumber(1_000_000),
            spendableBalance: new BigNumber(1_000_000),
            subAccounts: [usdtAccount],
          }),
        );

        const trxRow = screen.getByTestId("send-fee-payment-option-tronify-trx");
        await waitFor(() => expect(trxRow).toHaveAttribute("aria-disabled", "true"));
        expect(screen.getByTestId("send-fee-payment-option-tronify-trx-note")).toHaveTextContent(
          "You don't have enough TRX to pay the network fees with Tronify.",
        );

        await user.click(trxRow);

        expect(trxRow).toHaveAttribute("aria-pressed", "false");
        expect(screen.getByTestId("send-fee-payment-option-standard")).toHaveAttribute(
          "aria-pressed",
          "true",
        );
        expect(screen.getByTestId("send-fee-payment-option-tronify")).not.toHaveAttribute(
          "aria-disabled",
          "true",
        );
      });

      it("keeps Regular selectable without enough TRX, but blocks Review and says why", async () => {
        mockTronifySeamWithTrx();
        setMockStatus(
          createResolvedStatus(
            {
              gasLimit: new NotEnoughGas(undefined, {
                fees: "6.43",
                ticker: "TRX",
                cryptoName: "Tron",
              }),
            },
            { estimatedFees: new BigNumber(6_430_000) },
          ),
        );
        const user = await openPicker();
        await commit(user, "tronify");
        await waitFor(() => expect(screen.getByTestId("send-review-button")).toBeEnabled());

        await user.click(screen.getByTestId("send-fee-payment-entry"));
        await commit(user, "standard");

        expect(await screen.findByText(/You need 6\.43 TRX in your account/)).toBeVisible();
        expect(screen.getByTestId("send-review-button")).toBeDisabled();
      });
    });

    it("starts again from Amount once Tronify refunded the order", async () => {
      mockTronifySeam();

      renderSendFlow(tronAccount, {}, [], { flags: { gasSponsorship: { enabled: true } } });
      const user = setupFakeTimersUser();

      await navigateToRentSignature(user);
      await act(async () => {
        setMockOrchestrationState({
          phase: SPONSORED_PHASE.FAILED,
          failureKind: SPONSORED_FAILURE_KIND.ORDER_REFUNDED,
          paymentTxId: "tx-a-id",
        });
      });

      expect(
        await screen.findByText(
          "Tronify closed your energy rental order (tx-a-id) without delivering all of its energy. You can start again.",
        ),
      ).toBeVisible();
      mockSponsoredOrchestrationActions.retry.mockImplementationOnce(() =>
        setMockOrchestrationState({ phase: SPONSORED_PHASE.IDLE, failureKind: null }),
      );
      const startAgain = screen.getByTestId("send-sponsored-failure-retry");
      expect(startAgain).toHaveTextContent("Start again");

      await user.click(startAgain);

      expect(await screen.findByTestId("send-amount-step")).toBeVisible();
    });

    it("disables the sponsored option and says why when the USDT balance can't cover the rent", async () => {
      mockTronifySeam();
      const accountWithoutUsdt = createTronAccount({
        subAccounts: [createMockTronUsdtAccount({ parentId: "mock-tron-account-id" })],
      });

      renderSendFlow(accountWithoutUsdt, {}, [], { flags: { gasSponsorship: { enabled: true } } });
      const user = setupFakeTimersUser();

      await navigateToAmountScreen(user, VALID_TRON_RECIPIENT);
      await user.click(await screen.findByTestId("send-fee-payment-entry"));

      // The row turns disabled once the quote prices the rent.
      const sponsoredOption = await screen.findByTestId("send-fee-payment-option-tronify");
      await waitFor(() => expect(sponsoredOption).toHaveAttribute("aria-disabled", "true"));
      expect(screen.getByTestId("send-fee-payment-option-tronify-note")).toHaveTextContent(
        "You don't have enough USDT to cover the amount and the Tronify energy rental fee.",
      );

      await user.click(sponsoredOption);
      expect(screen.getByTestId("send-fee-payment-options")).toBeVisible();
    });
  });

  describe("Signature through the device intent executor", () => {
    beforeEach(() => {
      mockExecutorProps = null;
    });

    it("broadcasts once, persists the pending operation and confirms, despite a refresh during broadcast", async () => {
      setMockTransaction(
        createMinimalEvmTransaction({
          amount: new BigNumber("10000000000000000"),
          recipient: VALID_EVM_RECIPIENT,
        }),
      );
      const { broadcast, resolve } = deferBroadcast();
      const { user, store } = renderSendFlow(ethereumAccount, {}, [], {
        flags: { lwdNewSendFlowDeviceIntent: { enabled: true } },
      });

      await navigateToAmountScreen(user);
      await user.click(screen.getByTestId("send-review-button"));
      expect(await screen.findByTestId("mock-device-intent-executor")).toBeVisible();

      const executor = mockExecutorProps;
      if (!executor) throw new Error("The executor was not rendered");
      act(() => executor.intent.onResult?.(SIGNED_OPERATION));
      act(() => executor.onIntentJobComplete());
      act(() => executor.onIntentJobComplete());

      expect(screen.queryByTestId("mock-device-intent-executor")).not.toBeInTheDocument();
      expect(screen.getByTestId("send-signature-step")).toBeVisible();

      act(() => refreshTransaction());
      const operation = {
        id: "op-1",
        hash: "0xabc",
        type: "OUT",
        value: new BigNumber(1000),
        fee: new BigNumber(100),
        senders: ["sender"],
        recipients: ["recipient"],
        accountId: ethereumAccount.id,
        date: new Date(),
        blockHeight: null,
        blockHash: null,
        extra: {},
      } as Operation;
      await act(async () => resolve(operation));

      expect(await screen.findByTestId("send-confirmation-step")).toBeVisible();
      expect(broadcast).toHaveBeenCalledTimes(1);
      expect(broadcast).toHaveBeenCalledWith(SIGNED_OPERATION);
      const storedAccount = store
        .getState()
        .accounts.find((account: { id: string }) => account.id === ethereumAccount.id);
      expect(storedAccount?.pendingOperations).toEqual([
        expect.objectContaining({ id: "op-1", hash: "0xabc" }),
      ]);
    });
  });
});
