import { FIXTURE_REGISTRY } from "../../fixtures/redaction";
import { buildAppReference } from "./appReference";

describe("buildAppReference", () => {
  it("should give nothing when no app is present", () => {
    expect(buildAppReference(FIXTURE_REGISTRY, [])).toBeNull();
    expect(buildAppReference(FIXTURE_REGISTRY, ["<script>"])).toBeNull();
  });

  it("should list each present app once, sorted, with its commands and status words", () => {
    expect(buildAppReference(FIXTURE_REGISTRY, ["Solana", "Ethereum", "Solana"])).toBe(
      [
        "<reference_apps>",
        "App Ethereum",
        "E0 02 getAddress",
        "E0 04 signTransaction",
        "E0 04 startTransaction",
        "E0 04 storeTransaction",
        "E0 06 getAppConfiguration",
        "E0 08 signPersonalMessage",
        "E0 0A provideERC20TokenInformation",
        "E0 0C signEIP712Message",
        "E0 10 setEth2WithdrawalIndex",
        "E0 22 provideTrustedName",
        "6501 TransactionType not supported",
        "6985 Rejected by user",
        "6A80 Invalid EIP712 data",
        "6A84 Not enough space",
        "App Solana",
        "E0 05 getPubKey",
        "E0 06 signTransaction",
        "6808 Blind signature not enabled",
        "</reference_apps>",
      ].join("\n"),
    );
  });

  it("should name an app the registry does not know without any table", () => {
    expect(buildAppReference(FIXTURE_REGISTRY, ["Cardano"])).toBe(
      "<reference_apps>\nApp Cardano\n</reference_apps>",
    );
  });
});
