import { mockApp18Trustchain } from "@domain/entity-agent-intent-identity/schema.mock";
import type { TrustchainSDK, TrustchainSDKContext } from "@ledgerhq/ledger-key-ring-protocol/types";
import { buildCredentials } from "../__tests__/identityTestKit";
import { createApp18Sdk } from "./createApp18Sdk";

function fakeSdk() {
  return {
    getOrCreateTrustchain: jest
      .fn<
        ReturnType<TrustchainSDK["getOrCreateTrustchain"]>,
        Parameters<TrustchainSDK["getOrCreateTrustchain"]>
      >()
      .mockResolvedValue({ type: "created" as never, trustchain: mockApp18Trustchain() }),
  };
}

describe("createApp18Sdk", () => {
  it("should build the SDK with the App-18 context, the instance name and the api", () => {
    const createSdk = jest.fn((_context: TrustchainSDKContext) => fakeSdk());

    createApp18Sdk({
      name: "Ledger Wallet (Mac)",
      apiBaseUrl: "https://trustchain.example",
      createSdk,
    });

    expect(createSdk).toHaveBeenCalledTimes(1);
    expect(createSdk).toHaveBeenCalledWith({
      applicationId: 18,
      name: "Ledger Wallet (Mac)",
      apiBaseUrl: "https://trustchain.example",
    });
  });

  it("should return an SDK that adds this member with KEY_READER | KEY_CREATOR", async () => {
    const sdk = fakeSdk();

    await createApp18Sdk({
      name: "n",
      apiBaseUrl: "a",
      createSdk: () => sdk,
    }).getOrCreateTrustchain("device", buildCredentials());

    expect(sdk.getOrCreateTrustchain).toHaveBeenCalledTimes(1);
    expect(sdk.getOrCreateTrustchain).toHaveBeenCalledWith(
      "device",
      buildCredentials(),
      {
        softwareMemberPermissions: 0x03,
      },
      undefined,
      undefined,
    );
  });
});
