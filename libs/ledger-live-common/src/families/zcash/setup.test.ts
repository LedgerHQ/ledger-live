import { createBridges } from "@ledgerhq/coin-zcash/bridge";
import { setZcashShieldedEnabled, setZcashShieldedSendSupported } from "../../bridge/zcashRouting";
import { bridge } from "./setup";

jest.mock("@ledgerhq/coin-zcash/bridge", () => {
  const actual = jest.requireActual("@ledgerhq/coin-zcash/bridge");
  return { ...actual, createBridges: jest.fn(actual.createBridges) };
});

const setupOptions = () => {
  const calls = jest.mocked(createBridges).mock.calls;
  expect(calls).toHaveLength(1);
  return calls[0][2];
};

describe("zcash setup bridge", () => {
  afterEach(() => {
    setZcashShieldedEnabled(false);
    setZcashShieldedSendSupported(true);
  });

  it("should build the bridge from createBridges", () => {
    expect(bridge).toBe(jest.mocked(createBridges).mock.results[0].value);
  });

  it("should keep sends off when the engine is on but the host cannot send shielded", () => {
    setZcashShieldedEnabled(true);
    setZcashShieldedSendSupported(false);

    const options = setupOptions();

    expect(options?.isShieldedEnabled?.()).toBe(true);
    expect(options?.isShieldedSendEnabled?.()).toBe(false);
  });

  it("should turn sends on when the engine is on and the host can send shielded", () => {
    setZcashShieldedEnabled(true);
    setZcashShieldedSendSupported(true);

    expect(setupOptions()?.isShieldedSendEnabled?.()).toBe(true);
  });
});
