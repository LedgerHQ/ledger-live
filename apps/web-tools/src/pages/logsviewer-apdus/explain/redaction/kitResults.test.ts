import {
  FIXTURE_REGISTRY,
  describeNode,
  encodeBase58,
  exportedBytes,
  hex,
  patternBytes,
} from "../../fixtures/redaction";
import { projectKitResult, type KitSchemaId } from "./kitResults";
import { getVocabulary } from "./vocabulary";

const vocab = getVocabulary(FIXTURE_REGISTRY);

const project = (schemaId: KitSchemaId | undefined, kitResult: unknown) =>
  describeNode(projectKitResult(schemaId, kitResult, vocab));

const success = (data: unknown) => ({ status: "SUCCESS", data });

const OS_VERSION = {
  isBootloader: false,
  isOsu: false,
  targetId: 0x33200004,
  seTargetId: 0x33200004,
  seVersion: "1.4.0",
  seFlags: exportedBytes([0x9e, 0x00, 0x00, 0x0d]),
  mcuSephVersion: "1.0.3",
  mcuBootloaderVersion: "",
  hwVersion: "0a",
  langId: 1,
  recoverState: 3,
  secureElementFlags: {
    isPinValidated: true,
    hasMcuSerialNumber: true,
    hasValidCertificate: true,
    isCustomAuthorityConnectionAllowed: false,
    isSecureConnectionAllowed: true,
    isOnboarded: true,
    isMcuCodeSigned: true,
    isInRecoveryMode: false,
    hasEndorsementCertificateInSlot1: true,
    hasEndorsementCertificateInSlot2: false,
    numberOfWords: 24,
    currentWordIndex: 5,
    onboardingState: "restore-recover-backup",
  },
};

describe("projectKitResult", () => {
  it("should give null without a schema or a result", () => {
    expect(project(undefined, success(1))).toBeNull();
    expect(project("battery", undefined)).toBeNull();
  });

  it("should keep only a valid error code from an error result", () => {
    const error = {
      status: "ERROR",
      tag: "EthAppCommandError",
      errorCode: "6a80",
      message: "Address 0x5aAeb6053F3E94C9b9A09f33669435E7Ef1BeAed rejected",
      originalError: { stack: "/Users/alice/stack" },
    };
    expect(project("ethAddress", error)).toEqual({ status: "ERROR", errorCode: "6A80" });
    expect(project("ethAddress", { ...error, errorCode: "not a code" })).toEqual({
      status: "ERROR",
      errorCode: null,
    });
    expect(project("ethAddress", { status: "ERROR" })).toEqual({
      status: "ERROR",
      errorCode: null,
    });
  });

  it("should give null for an envelope that is neither success nor error", () => {
    expect(project("battery", { status: "PENDING", data: 1 })).toBeNull();
    expect(project("battery", "SUCCESS")).toBeNull();
  });

  it("should give null when the data misses its schema", () => {
    expect(project("battery", success("100%"))).toBeNull();
    expect(project("osVersion", success({ ...OS_VERSION, targetId: "33200004" }))).toBeNull();
    expect(project("appAndVersion", success({ name: 1 }))).toBeNull();
    expect(project("listApps", success({ length: 3 }))).toBeNull();
    expect(project("ethAppConfiguration", success({ version: "1.0" }))).toBeNull();
    expect(project("signature", success(null))).toBeNull();
    expect(project("void", success({ unexpected: true }))).toBeNull();
    expect(project("solanaPubKey", success(42))).toBeNull();
  });

  it("should keep the app name only when it is a registry key", () => {
    expect(
      project(
        "appAndVersion",
        success({ name: "Ethereum", version: "1.13.0", flags: { hex: "0x02" } }),
      ),
    ).toEqual({
      status: "SUCCESS",
      data: { name: "Ethereum", version: "1.13.0" },
    });
    expect(project("appAndVersion", success({ name: "Secret", version: "1.13.0-rc" }))).toEqual({
      status: "SUCCESS",
      data: { name: "{AppName:text:Secret}", version: "{Version:text:1.13.0-rc}" },
    });
  });

  it("should keep the OS version allowlist and drop seed and recovery details", () => {
    const projected = project("osVersion", success(OS_VERSION));
    expect(projected).toEqual({
      status: "SUCCESS",
      data: {
        isBootloader: false,
        isOsu: false,
        targetId: 0x33200004,
        seTargetId: 0x33200004,
        mcuTargetId: null,
        seVersion: "1.4.0",
        mcuSephVersion: "1.0.3",
        mcuBootloaderVersion: null,
        hwVersion: "0A",
        langId: 1,
        secureElementFlags: {
          isPinValidated: true,
          isOnboarded: true,
          isInRecoveryMode: false,
          hasValidCertificate: true,
          isMcuCodeSigned: true,
        },
      },
    });
    const text = JSON.stringify(projected);
    [
      "seFlags",
      "recoverState",
      "numberOfWords",
      "currentWordIndex",
      "onboardingState",
      "restore-recover-backup",
    ].forEach(word => expect(text).not.toContain(word));
  });

  it("should hide an OS hardware version that is not hex", () => {
    const projected = project(
      "osVersion",
      success({ ...OS_VERSION, hwVersion: "rev-b", langId: undefined, seTargetId: null }),
    );
    expect(projected).toMatchObject({
      data: { hwVersion: "{Version:text:rev-b}", langId: null, seTargetId: null },
    });
  });

  it("should keep a battery number or its named flags", () => {
    expect(project("battery", success(-1))).toEqual({ status: "SUCCESS", data: -1 });
    expect(
      project(
        "battery",
        success({ charging: 2, issueCharging: false, issueTemperature: true, issueBattery: false }),
      ),
    ).toEqual({
      status: "SUCCESS",
      data: { charging: "qi", issueCharging: false, issueTemperature: true, issueBattery: false },
    });
  });

  it("should count listed apps without naming them", () => {
    const apps = [
      { appName: "Bitcoin", appFullHash: "ab".repeat(32) },
      { appName: "Alice's private app" },
    ];
    const projected = project("listApps", success(apps));
    expect(projected).toEqual({ status: "SUCCESS", data: { appsCount: 2 } });
    expect(JSON.stringify(projected)).not.toContain("Alice");
  });

  it("should give a null data for commands without a result", () => {
    expect(project("void", success(undefined))).toEqual({ status: "SUCCESS", data: null });
    expect(project("void", { status: "SUCCESS" })).toEqual({ status: "SUCCESS", data: null });
  });

  it("should hide every Ethereum address field", () => {
    const publicKey = hex(patternBytes(65, 1));
    const chainCode = patternBytes(32, 2);
    expect(
      project(
        "ethAddress",
        success({
          publicKey,
          address: "0x5aAeb6053F3E94C9b9A09f33669435E7Ef1BeAed",
          chainCode: exportedBytes(chainCode),
        }),
      ),
    ).toEqual({
      status: "SUCCESS",
      data: {
        publicKey: `{PubKey:bytes:0x${publicKey}}`,
        address: "{Address:bytes:0x5aaeb6053f3e94c9b9a09f33669435e7ef1beaed}",
        chainCode: `{ChainCode:bytes:0x${hex(chainCode)}}`,
      },
    });
  });

  it("should accept a missing chain code and refuse unreadable address fields", () => {
    const base = { publicKey: "04ab", address: "0x5aAeb6053F3E94C9b9A09f33669435E7Ef1BeAed" };
    expect(project("ethAddress", success({ ...base, chainCode: null }))).toMatchObject({
      data: { chainCode: null },
    });
    expect(project("ethAddress", success(base))).toMatchObject({ data: { chainCode: null } });
    expect(project("ethAddress", success({ ...base, chainCode: 5 }))).toBeNull();
    expect(project("ethAddress", success({ ...base, publicKey: 5 }))).toBeNull();
    expect(project("ethAddress", success({ ...base, address: 5 }))).toBeNull();
    expect(project("ethAddress", success("0x5aAeb6053F3E94C9b9A09f33669435E7Ef1BeAed"))).toBeNull();
  });

  it("should keep the Ethereum app configuration flags", () => {
    expect(
      project(
        "ethAppConfiguration",
        success({
          blindSigningEnabled: true,
          web3ChecksEnabled: false,
          web3ChecksOptIn: false,
          version: "1.13.0",
        }),
      ),
    ).toEqual({
      status: "SUCCESS",
      data: {
        blindSigningEnabled: true,
        web3ChecksEnabled: false,
        web3ChecksOptIn: false,
        version: "1.13.0",
      },
    });
  });

  it("should only say a signature is present", () => {
    const signature = { v: 27, r: "aa".repeat(32), s: "bb".repeat(32) };
    const projected = project("signature", success(signature));
    expect(projected).toEqual({ status: "SUCCESS", data: { signature: "present" } });
    expect(JSON.stringify(projected)).not.toContain("aaaa");
  });

  it("should hide the Solana public key as bytes", () => {
    const key = patternBytes(32, 3);
    expect(project("solanaPubKey", success(encodeBase58(key)))).toEqual({
      status: "SUCCESS",
      data: `{PubKey:bytes:0x${hex(key)}}`,
    });
  });
});
