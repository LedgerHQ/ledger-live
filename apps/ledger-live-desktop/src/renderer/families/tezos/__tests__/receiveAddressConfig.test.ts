import { mockReceiveFamilyConfigInput } from "@features/flow-receive/types.mock";
import { receiveAddressConfig } from "../receiveAddressConfig";

describe("Tezos receive notices", () => {
  it("requests delegated-funds information before it is available", () => {
    expect(receiveAddressConfig(mockReceiveFamilyConfigInput({ asset: { id: "tezos" } }))).toEqual({
      readsReceiveNotices: true,
    });
  });

  it.each([
    [{ delegatedFunds: true }, ["tezosDelegation"]],
    [{}, undefined],
  ] as const)("uses the delegated-funds notice from the data source", (receiveNotices, notices) => {
    expect(
      receiveAddressConfig(mockReceiveFamilyConfigInput({ asset: { id: "tezos" }, receiveNotices }))
        .notices,
    ).toEqual(notices);
  });
});
