import React from "react";
import BigNumber from "bignumber.js";
import { render, screen } from "tests/testSetup";
import { createFixtureAccount } from "@ledgerhq/coin-bitcoin/fixtures/common.fixtures";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { TFunction } from "i18next";
import { Operation } from "@ledgerhq/types-live";
import { DataList } from "~/renderer/drawers/OperationDetails";
import { importLLDCoinFamily } from "~/renderer/families";
import operationDetails from "../operationDetails";

const { OperationDetailsExtra, addressCell } = operationDetails;

// Preload so useLLDCoinFamily resolves synchronously on first render instead of suspending.
beforeAll(async () => {
  await Promise.all([importLLDCoinFamily("bitcoin"), importLLDCoinFamily("zcash")]);
});

const mockT = ((key: string) => key) as TFunction;

// Orchard-only unified address, as a shielded destination recovered by the
// shielded leg of a send would read.
const SHIELDED_ADDRESS =
  "u1u2h4ce7e2cn3z4nzur95muq2dl4da9x8h8kdp2l80gm9nl9raj8zzpx79ycjnfvar4v5exea5pqr5y9qsnlp0cdunwf9yjjx5c4q7ar9";

const ZCASH_OPERATION_TYPES = [
  "SHIELDED_TX_SAPLING_IN",
  "SHIELDED_TX_SAPLING_OUT",
  "SHIELDED_TX_ORCHARD_IN",
  "SHIELDED_TX_ORCHARD_OUT",
] as const;

const createOperation = (
  type: string,
  options: { senders?: string[]; recipients?: string[] } = {},
): Operation =>
  ({
    id: `op-${type}-1`,
    hash: "0xhash",
    type,
    value: new BigNumber(1000),
    fee: new BigNumber(100),
    senders: options.senders ?? ["sender1"],
    recipients: options.recipients ?? ["recipient1"],
    blockHash: null,
    blockHeight: null,
    accountId: "account-1",
    date: new Date(),
    extra: {},
  }) as Operation;

const zcashAccount = {
  ...createFixtureAccount(),
  currency: getCryptoCurrencyById("zcash"),
};

const bitcoinAccount = createFixtureAccount();

describe("Zcash operationDetails", () => {
  describe("OperationDetailsExtra", () => {
    it.each(ZCASH_OPERATION_TYPES)(
      "should render OperationDetailsExtra for Zcash account with %s operation type",
      operationType => {
        const operation = createOperation(operationType);
        render(<OperationDetailsExtra account={zcashAccount} operation={operation} />);

        expect(screen.getByText("Transaction type")).toBeInTheDocument();
      },
    );

    it("should return null for Bitcoin account and operation", () => {
      const operation = createOperation("IN");
      const { container } = render(
        <OperationDetailsExtra account={bitcoinAccount} operation={operation} />,
      );

      expect(container.firstChild).toBeNull();
    });

    it("should render the Memo section when operation.extra.memo is set", () => {
      const operation = {
        ...createOperation("SHIELDED_TX_IRONWOOD_OUT"),
        extra: { zcashShielded: true, memo: "Invoice #42" },
      } as never;

      render(<OperationDetailsExtra account={zcashAccount} operation={operation} />);

      expect(screen.getByText("Memo")).toBeInTheDocument();
      expect(screen.getByText("Invoice #42")).toBeInTheDocument();
    });

    // The optimistic operation emitted right after signing is a plain OUT, which has
    // no transaction-type label: the memo section must render on its own.
    it("should render the Memo section alone for an OUT operation", () => {
      const operation = {
        ...createOperation("OUT"),
        extra: { zcashShielded: true, memo: "Invoice #43" },
      } as never;

      render(<OperationDetailsExtra account={zcashAccount} operation={operation} />);

      expect(screen.getByText("Memo")).toBeInTheDocument();
      expect(screen.getByText("Invoice #43")).toBeInTheDocument();
      expect(screen.queryByText("Transaction type")).not.toBeInTheDocument();
    });

    it("should identify a shielding OUT operation as private", () => {
      const operation = {
        ...createOperation("OUT"),
        extra: { zcashShielded: true, zcashPrivate: true },
      } as never;

      render(<OperationDetailsExtra account={zcashAccount} operation={operation} />);

      expect(screen.getByText("Transaction type")).toBeInTheDocument();
      expect(screen.getByText("🛡 Private (Ironwood)")).toBeInTheDocument();
    });

    it("should not render a Memo section when extra.memo is absent", () => {
      const operation = {
        ...createOperation("SHIELDED_TX_IRONWOOD_OUT"),
        extra: { zcashShielded: true },
      } as never;

      render(<OperationDetailsExtra account={zcashAccount} operation={operation} />);

      expect(screen.queryByText("Memo")).not.toBeInTheDocument();
    });

    describe("block height", () => {
      it("renders the height of a confirmed shielded operation, without a thousands separator", () => {
        const operation = {
          ...createOperation("SHIELDED_TX_ORCHARD_IN"),
          blockHeight: 3428200,
        } as Operation;

        render(<OperationDetailsExtra account={zcashAccount} operation={operation} />);

        expect(screen.getByText("Block height")).toBeInTheDocument();
        expect(screen.getByText("3428200")).toBeInTheDocument();
        // Copied into a shielded wallet as its birthday height.
        expect(screen.getByText("3428200")).toHaveStyle("user-select: text");
      });

      it("renders the height of a transparent operation, which has no other extra section", () => {
        const operation = { ...createOperation("IN"), blockHeight: 3428200 } as Operation;

        const { container } = render(
          <OperationDetailsExtra account={zcashAccount} operation={operation} />,
        );

        expect(container.firstChild).not.toBeNull();
        expect(screen.getByText("Block height")).toBeInTheDocument();
        expect(screen.getByText("3428200")).toBeInTheDocument();
        expect(screen.queryByText("Transaction type")).not.toBeInTheDocument();
      });

      it("renders no block height for a pending operation", () => {
        const operation = createOperation("SHIELDED_TX_ORCHARD_IN");

        render(<OperationDetailsExtra account={zcashAccount} operation={operation} />);

        expect(screen.queryByText("Block height")).not.toBeInTheDocument();
      });

      it("renders nothing for a pending transparent operation", () => {
        const { container } = render(
          <OperationDetailsExtra account={zcashAccount} operation={createOperation("IN")} />,
        );

        expect(container.firstChild).toBeNull();
      });

      it("renders no block height for a Bitcoin account", () => {
        const operation = { ...createOperation("IN"), blockHeight: 3428200 } as Operation;

        const { container } = render(
          <OperationDetailsExtra account={bitcoinAccount} operation={operation} />,
        );

        expect(container.firstChild).toBeNull();
      });
    });
  });

  describe("getConfirmationsI18nKey", () => {
    it("labels the confirmation count for Zcash", () => {
      expect(operationDetails.getConfirmationsI18nKey({ currencyId: "zcash" })).toBe(
        "zcash.operationDetails.confirmations",
      );
    });

    it("keeps the bare count for Bitcoin and any other currency", () => {
      expect(operationDetails.getConfirmationsI18nKey({ currencyId: "bitcoin" })).toBeNull();
      expect(operationDetails.getConfirmationsI18nKey({ currencyId: "litecoin" })).toBeNull();
    });
  });
});

const zcashCurrency = getCryptoCurrencyById("zcash");

describe("addressCell", () => {
  describe("Zcash shielded operations", () => {
    it("should show the address when discreet mode is off (sapling)", () => {
      const address = "zs1abc123def456";
      const operation = createOperation("SHIELDED_TX_SAPLING_IN", {
        senders: [address],
      });

      const AddressCell = addressCell["SHIELDED_TX_SAPLING_IN"];

      const { container } = render(<AddressCell operation={operation} currency={zcashCurrency} />, {
        initialState: {
          settings: {},
          settingsSecurity: { hideBalance: false },
        },
      });

      expect(container).toHaveTextContent(address);
    });

    it("should show asterisks instead of the address when discreet mode is on (sapling)", () => {
      const address = "zs1abc123def456";
      const operation = createOperation("SHIELDED_TX_SAPLING_OUT", {
        recipients: [address],
      });

      const AddressCell = addressCell["SHIELDED_TX_SAPLING_OUT"];

      const { container } = render(<AddressCell operation={operation} currency={zcashCurrency} />, {
        initialState: {
          settings: {},
          settingsSecurity: { hideBalance: true },
        },
      });

      const asterisks = "*".repeat(address.length);
      expect(screen.getByText(asterisks)).toBeInTheDocument();
      expect(container).not.toHaveTextContent(address);
    });

    it("should show the address when discreet mode is off (orchard)", () => {
      const address = "zs1abc123def456";
      const operation = createOperation("SHIELDED_TX_ORCHARD_IN", {
        senders: [address],
      });

      const AddressCell = addressCell["SHIELDED_TX_ORCHARD_IN"];

      const { container } = render(<AddressCell operation={operation} currency={zcashCurrency} />, {
        initialState: {
          settings: {},
          settingsSecurity: { hideBalance: false },
        },
      });

      expect(container).toHaveTextContent(address);
    });

    it("should show asterisks instead of the address when discreet mode is on (orchard)", () => {
      const address = "zs1abc123def456";
      const operation = createOperation("SHIELDED_TX_ORCHARD_OUT", {
        recipients: [address],
      });

      const AddressCell = addressCell["SHIELDED_TX_ORCHARD_OUT"];

      const { container } = render(<AddressCell operation={operation} currency={zcashCurrency} />, {
        initialState: {
          settings: {},
          settingsSecurity: { hideBalance: true },
        },
      });

      const asterisks = "*".repeat(address.length);
      expect(screen.getByText(asterisks)).toBeInTheDocument();
      expect(container).not.toHaveTextContent(address);
    });
  });

  // A send into a shielded pool keeps the OUT type while its recipient is the
  // shielded address the shielded leg recovered.
  describe("Zcash private OUT operations", () => {
    it("should show asterisks instead of a shielded recipient when discreet mode is on", () => {
      const operation = createOperation("OUT", { recipients: [SHIELDED_ADDRESS] });

      const AddressCell = addressCell["OUT"];

      const { container } = render(<AddressCell operation={operation} currency={zcashCurrency} />, {
        initialState: {
          settings: {},
          settingsSecurity: { hideBalance: true },
        },
      });

      const asterisks = "*".repeat(SHIELDED_ADDRESS.length);
      expect(screen.getByText(asterisks)).toBeInTheDocument();
      expect(container).not.toHaveTextContent(SHIELDED_ADDRESS);
    });

    it("should show the shielded recipient when discreet mode is off", () => {
      const operation = createOperation("OUT", { recipients: [SHIELDED_ADDRESS] });

      const AddressCell = addressCell["OUT"];

      const { container } = render(<AddressCell operation={operation} currency={zcashCurrency} />, {
        initialState: {
          settings: {},
          settingsSecurity: { hideBalance: false },
        },
      });

      expect(container).toHaveTextContent(SHIELDED_ADDRESS);
    });

    it("should show a transparent recipient of an OUT even when discreet mode is on", () => {
      const address = "bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh";
      const operation = createOperation("OUT", { recipients: [address] });

      const AddressCell = addressCell["OUT"];

      const { container } = render(
        <AddressCell operation={operation} currency={bitcoinCurrency} />,
        {
          initialState: {
            settings: {},
            settingsSecurity: { hideBalance: true },
          },
        },
      );

      expect(container).toHaveTextContent(address);
    });
  });
});

const bitcoinCurrency = getCryptoCurrencyById("bitcoin");

describe("splitAddress", () => {
  describe("Zcash shielded operations", () => {
    it.each(ZCASH_OPERATION_TYPES)(
      "should show the address when discreet mode is off for %s",
      operationType => {
        const address = "zs1abc123def456";
        const operation = createOperation(operationType, {
          senders: operationType.includes("IN") ? [address] : undefined,
          recipients: operationType.includes("OUT") ? [address] : undefined,
        });

        const { container } = render(
          <DataList
            lines={[address]}
            t={mockT}
            cryptoCurrency={zcashCurrency}
            operation={operation}
          />,
          {
            initialState: {
              settings: {},
              settingsSecurity: { hideBalance: false },
            },
          },
        );

        expect(container).toHaveTextContent(address);
      },
    );

    it.each(ZCASH_OPERATION_TYPES)(
      "should show asterisks when discreet mode is on for %s",
      operationType => {
        const address = "zs1abc123def456";
        const operation = createOperation(operationType, {
          senders: operationType.includes("IN") ? [address] : undefined,
          recipients: operationType.includes("OUT") ? [address] : undefined,
        });

        const { container } = render(
          <DataList
            lines={[address]}
            t={mockT}
            cryptoCurrency={zcashCurrency}
            operation={operation}
          />,
          {
            initialState: {
              settings: {},
              settingsSecurity: { hideBalance: true },
            },
          },
        );

        const asterisks = "*".repeat(address.length);
        expect(container).toHaveTextContent(asterisks);
        expect(container).not.toHaveTextContent(address);
      },
    );
  });

  describe("Zcash private OUT operations", () => {
    it("should show asterisks for the shielded recipient line when discreet mode is on", () => {
      const operation = createOperation("OUT", { recipients: [SHIELDED_ADDRESS] });

      const { container } = render(
        <DataList
          lines={[SHIELDED_ADDRESS]}
          t={mockT}
          cryptoCurrency={zcashCurrency}
          operation={operation}
        />,
        {
          initialState: {
            settings: {},
            settingsSecurity: { hideBalance: true },
          },
        },
      );

      expect(container).toHaveTextContent("*".repeat(SHIELDED_ADDRESS.length));
      expect(container).not.toHaveTextContent(SHIELDED_ADDRESS);
    });

    it("should show the shielded recipient line when discreet mode is off", () => {
      const operation = createOperation("OUT", { recipients: [SHIELDED_ADDRESS] });

      const { container } = render(
        <DataList
          lines={[SHIELDED_ADDRESS]}
          t={mockT}
          cryptoCurrency={zcashCurrency}
          operation={operation}
        />,
        {
          initialState: {
            settings: {},
            settingsSecurity: { hideBalance: false },
          },
        },
      );

      expect(container).toHaveTextContent(SHIELDED_ADDRESS);
    });

    // The senders of such a send are transparent addresses the chain already
    // publishes, and the drawer renders them from the same OUT operation.
    it("should show the transparent sender lines of the same operation", () => {
      const senderAddress = "t1b1Rbw2shhJkP6MCnCyxCPuyFedHrwKty8";
      const operation = createOperation("OUT", {
        senders: [senderAddress],
        recipients: [SHIELDED_ADDRESS],
      });

      const { container } = render(
        <DataList
          lines={[senderAddress]}
          t={mockT}
          cryptoCurrency={zcashCurrency}
          operation={operation}
        />,
        {
          initialState: {
            settings: {},
            settingsSecurity: { hideBalance: true },
          },
        },
      );

      expect(container).toHaveTextContent(senderAddress);
    });
  });

  describe("Bitcoin IN and OUT operations", () => {
    it("should show recipient address for IN operation regardless of discreet mode", () => {
      const recipientAddress = "bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh";
      const operation = createOperation("IN", { recipients: [recipientAddress] });

      const { container } = render(
        <DataList
          lines={[recipientAddress]}
          t={mockT}
          cryptoCurrency={bitcoinCurrency}
          operation={operation}
        />,
        {
          initialState: {
            settings: {},
            settingsSecurity: { hideBalance: false },
          },
        },
      );

      expect(container).toHaveTextContent(recipientAddress);
    });

    it("should show recipient address for IN operation when discreet mode is on (no effect)", () => {
      const recipientAddress = "bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh";
      const operation = createOperation("IN", { recipients: [recipientAddress] });

      const { container } = render(
        <DataList
          lines={[recipientAddress]}
          t={mockT}
          cryptoCurrency={bitcoinCurrency}
          operation={operation}
        />,
        {
          initialState: {
            settings: {},
            settingsSecurity: { hideBalance: true },
          },
        },
      );

      expect(container).toHaveTextContent(recipientAddress);
    });

    it("should show sender address for OUT operation regardless of discreet mode", () => {
      const senderAddress = "bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh";
      const operation = createOperation("OUT", { senders: [senderAddress] });

      const { container } = render(
        <DataList
          lines={[senderAddress]}
          t={mockT}
          cryptoCurrency={bitcoinCurrency}
          operation={operation}
        />,
        {
          initialState: {
            settings: {},
            settingsSecurity: { hideBalance: false },
          },
        },
      );

      expect(container).toHaveTextContent(senderAddress);
    });

    it("should show sender address for OUT operation when discreet mode is on (no effect)", () => {
      const senderAddress = "bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh";
      const operation = createOperation("OUT", { senders: [senderAddress] });

      const { container } = render(
        <DataList
          lines={[senderAddress]}
          t={mockT}
          cryptoCurrency={bitcoinCurrency}
          operation={operation}
        />,
        {
          initialState: {
            settings: {},
            settingsSecurity: { hideBalance: true },
          },
        },
      );

      expect(container).toHaveTextContent(senderAddress);
    });
  });
});
