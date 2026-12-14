import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { log } from "@ledgerhq/logs";
import { liveConfig } from "../../config/sharedConfig";
import {
  DEFAULT_MIN_NEURON_STAKE,
  DEFAULT_TRANSFER_FEE,
  getIcpMinNeuronStake,
  getIcpTransferFee,
} from "./tuning";

jest.mock("@ledgerhq/logs", () => ({ log: jest.fn() }));

describe("Internet Computer tuning readers", () => {
  const icp = getCryptoCurrencyById("internet_computer");

  beforeAll(() => LiveConfig.setConfig(liveConfig));
  afterEach(() => {
    LiveConfig.setAllOverrides({});
    jest.mocked(log).mockClear();
  });

  it("answers the defaults without an override", () => {
    expect(getIcpTransferFee(icp)).toBe(BigInt(DEFAULT_TRANSFER_FEE));
    expect(getIcpMinNeuronStake(icp)).toBe(BigInt(DEFAULT_MIN_NEURON_STAKE));
  });

  it("answers the configured values", () => {
    LiveConfig.setOverride("config_currency_internet_computer", {
      fees: { transferFee: 20_000 },
      staking: { minNeuronStake: 200_000_000 },
    });

    expect(getIcpTransferFee(icp)).toBe(20_000n);
    expect(getIcpMinNeuronStake(icp)).toBe(200_000_000n);
  });

  it("falls back to the defaults and logs when a value is invalid", () => {
    LiveConfig.setOverride("config_currency_internet_computer", {
      fees: { transferFee: -1 },
      staking: { minNeuronStake: 0 },
    });

    expect(getIcpTransferFee(icp)).toBe(BigInt(DEFAULT_TRANSFER_FEE));
    expect(getIcpMinNeuronStake(icp)).toBe(BigInt(DEFAULT_MIN_NEURON_STAKE));
    expect(log).toHaveBeenCalledTimes(2);
    expect(log).toHaveBeenCalledWith(
      "internet_computer",
      expect.stringContaining("fees.transferFee"),
    );
  });
});
