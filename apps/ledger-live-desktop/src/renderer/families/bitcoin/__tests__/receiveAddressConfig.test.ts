import { mockReceiveFamilyConfigInput } from "@features/flow-receive/types.mock";
import { receiveAddressConfig } from "../receiveAddressConfig";

describe("Bitcoin receive notices", () => {
  it.each([
    ["native segwit", "native segwit", ["utxo"]],
    ["Taproot", "taproot", ["utxo", "taproot"]],
    ["unknown derivation", null, ["utxo"]],
  ] as const)("shows the expected notices for %s", (_label, derivationTag, notices) => {
    expect(receiveAddressConfig(mockReceiveFamilyConfigInput({ derivationTag })).notices).toEqual(
      notices,
    );
  });

  it("shows the staking notice on Dash", () => {
    expect(
      receiveAddressConfig(mockReceiveFamilyConfigInput({ asset: { id: "dash" } })).notices,
    ).toEqual(["utxo", "dashStaking"]);
  });
});
