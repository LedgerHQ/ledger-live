import { getBalance } from "../logic/account/getBalance";
import { createApi } from "./index";

jest.mock("../logic/account/getBalance");

const mockedGetBalance = getBalance as jest.MockedFunction<typeof getBalance>;
const ADDRESS = "f1abjxfbp274xpdqcpuaykwkfb43omjotacm2p3za";
const context = {} as Parameters<ReturnType<typeof createApi>["getBalance"]>[0];

describe("createApi getBalance", () => {
  beforeEach(() => jest.resetAllMocks());

  it("returns the native and token balances of the logic", async () => {
    const balances = [
      { value: 1n, asset: { type: "native" as const } },
      {
        value: 2n,
        asset: { type: "erc20" as const, assetReference: "0xabc", assetOwner: ADDRESS },
      },
    ];
    mockedGetBalance.mockResolvedValueOnce(balances);

    await expect(createApi().getBalance(context, ADDRESS)).resolves.toEqual(balances);
    expect(mockedGetBalance).toHaveBeenCalledWith(ADDRESS);
  });

  it("rejects balance options, which the module does not declare", async () => {
    await expect(
      createApi().getBalance(context, ADDRESS, { tokens: [] } as never),
    ).rejects.toThrow();
    expect(mockedGetBalance).not.toHaveBeenCalled();
  });
});
