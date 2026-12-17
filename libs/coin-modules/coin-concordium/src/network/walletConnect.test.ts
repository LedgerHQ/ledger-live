import type { SessionTypes } from "@walletconnect/types";
import { CONCORDIUM_CHAIN_IDS } from "../constants";
import { noopLogger } from "../test/fixtures";
import { createWalletConnectStorage } from "./walletConnectStorage";

const RELAY_URL = "wss://relay.walletconnect.com";
const PROJECT_ID = "test-project-id";
const SETTINGS = { relayUrl: RELAY_URL, projectId: PROJECT_ID };

type WalletConnectModule = typeof import("./walletConnect");

// The SignClient is process-wide, so each test loads a fresh module.
let ConcordiumWalletConnect: WalletConnectModule["ConcordiumWalletConnect"];
let setWalletConnect: WalletConnectModule["setWalletConnect"];
let clearWalletConnect: WalletConnectModule["clearWalletConnect"];
let getWalletConnect: WalletConnectModule["getWalletConnect"];

// Mock SignClient
const mockSignClientInit = jest.fn();
const mockSessionGetAll = jest.fn();
const mockDisconnect = jest.fn();
const mockRequest = jest.fn();
const mockConnect = jest.fn();
const mockPairingGetAll = jest.fn();
const mockPairingDelete = jest.fn();

jest.mock("@walletconnect/sign-client", () => ({
  __esModule: true,
  default: {
    init: (options: unknown) => mockSignClientInit(options),
  },
}));

const createMockSession = (overrides: Partial<SessionTypes.Struct> = {}): SessionTypes.Struct =>
  ({
    topic: "test-topic",
    expiry: Math.floor(Date.now() / 1000) + 3600, // 1 hour from now
    namespaces: {
      ccd: {
        chains: [CONCORDIUM_CHAIN_IDS.mainnet],
        methods: ["create_account"],
        events: [],
        accounts: [],
      },
    },
    ...overrides,
  }) as SessionTypes.Struct;

// Pairs once per session, so that getSession treats each one as approved by `wc`.
const approveSessions = async (
  wc: InstanceType<WalletConnectModule["ConcordiumWalletConnect"]>,
  ...sessions: SessionTypes.Struct[]
) => {
  for (const session of sessions) {
    mockConnect.mockResolvedValueOnce({ uri: "wc:test", approval: () => Promise.resolve(session) });
    const { approval } = await wc.initiatePairing(
      "mainnet",
      CONCORDIUM_CHAIN_IDS.mainnet,
      SETTINGS,
      noopLogger,
    );
    await approval();
  }
};

describe("walletConnect", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.isolateModules(() => {
      ({ ConcordiumWalletConnect, setWalletConnect, clearWalletConnect, getWalletConnect } =
        jest.requireActual<WalletConnectModule>("./walletConnect"));
    });

    // Default mock implementations
    mockSignClientInit.mockResolvedValue({
      session: { getAll: mockSessionGetAll },
      disconnect: mockDisconnect,
      request: mockRequest,
      connect: mockConnect,
      pairing: { getAll: mockPairingGetAll, delete: mockPairingDelete },
    });
    mockSessionGetAll.mockReturnValue([]);
    mockPairingGetAll.mockReturnValue([]);
  });

  describe("ConcordiumWalletConnect", () => {
    describe("getClient", () => {
      it("should initialize SignClient", async () => {
        const wc = new ConcordiumWalletConnect();
        await wc.getClient(SETTINGS, noopLogger);

        expect(mockSignClientInit).toHaveBeenCalledWith(
          expect.objectContaining({ relayUrl: RELAY_URL }),
        );
      });

      it("should leave the storage to WalletConnect by default", async () => {
        await new ConcordiumWalletConnect().getClient(SETTINGS, noopLogger);

        expect(mockSignClientInit).toHaveBeenCalledWith({
          projectId: PROJECT_ID,
          relayUrl: RELAY_URL,
        });
      });

      it("should initialize SignClient with the injected storage", async () => {
        const storage = createWalletConnectStorage({
          getAllKeys: () => [],
          getString: () => undefined,
          set: () => {},
          remove: () => {},
        });
        await setWalletConnect(storage).getClient(SETTINGS, noopLogger);

        expect(mockSignClientInit).toHaveBeenCalledWith({
          projectId: PROJECT_ID,
          relayUrl: RELAY_URL,
          storage,
        });
      });

      it("should return cached client on subsequent calls", async () => {
        const wc = new ConcordiumWalletConnect();
        const client1 = await wc.getClient(SETTINGS, noopLogger);
        const client2 = await wc.getClient(SETTINGS, noopLogger);

        expect(client1).toBe(client2);
        expect(mockSignClientInit).toHaveBeenCalledTimes(1);
      });

      it("should throw and reset client on initialization error", async () => {
        mockSignClientInit.mockRejectedValueOnce(new Error("Init failed"));
        const wc = new ConcordiumWalletConnect();

        await expect(wc.getClient(SETTINGS, noopLogger)).rejects.toThrow("Init failed");
        expect(wc.client).toBeNull();
      });

      it("should retry initialization after a failure", async () => {
        mockSignClientInit.mockRejectedValueOnce(new Error("Init failed"));
        const wc = new ConcordiumWalletConnect();

        await expect(wc.getClient(SETTINGS, noopLogger)).rejects.toThrow("Init failed");
        await expect(wc.getClient(SETTINGS, noopLogger)).resolves.toBeDefined();
        expect(mockSignClientInit).toHaveBeenCalledTimes(2);
      });

      it("should share one SignClient across instances", async () => {
        const [client1, client2] = await Promise.all([
          new ConcordiumWalletConnect().getClient(SETTINGS, noopLogger),
          new ConcordiumWalletConnect().getClient(SETTINGS, noopLogger),
        ]);

        expect(client1).toBe(client2);
        expect(mockSignClientInit).toHaveBeenCalledTimes(1);
      });

      it("should keep the first relay until restart", async () => {
        await new ConcordiumWalletConnect().getClient(SETTINGS, noopLogger);
        await new ConcordiumWalletConnect().getClient(
          { ...SETTINGS, relayUrl: "wss://other.example" },
          noopLogger,
        );

        expect(mockSignClientInit).toHaveBeenCalledTimes(1);
        expect(mockSignClientInit).toHaveBeenCalledWith(
          expect.objectContaining({ relayUrl: RELAY_URL }),
        );
      });

      it("should init the SignClient with the project id from the settings", async () => {
        await new ConcordiumWalletConnect().getClient(SETTINGS, noopLogger);

        expect(mockSignClientInit).toHaveBeenCalledWith({
          projectId: PROJECT_ID,
          relayUrl: RELAY_URL,
        });
      });

      it("should keep the first project id and log the ignored change", async () => {
        const logger = jest.fn();
        const client1 = await new ConcordiumWalletConnect().getClient(SETTINGS, logger);
        const other = { ...SETTINGS, projectId: "other-project-id" };

        const client2 = await new ConcordiumWalletConnect().getClient(other, logger);

        expect(client2).toBe(client1);
        expect(mockSignClientInit).toHaveBeenCalledTimes(1);
        expect(mockSignClientInit).toHaveBeenCalledWith({
          projectId: PROJECT_ID,
          relayUrl: RELAY_URL,
        });
        expect(logger).toHaveBeenCalledWith(
          "concordium-onboarding",
          "Ignoring a WalletConnect settings change until restart",
          { active: SETTINGS, requested: other },
        );
      });

      it("should log a settings change on the same instance too", async () => {
        const logger = jest.fn();
        const wc = new ConcordiumWalletConnect();
        await wc.getClient(SETTINGS, logger);
        const other = { ...SETTINGS, projectId: "other-project-id" };

        await wc.getClient(other, logger);

        expect(mockSignClientInit).toHaveBeenCalledTimes(1);
        expect(logger).toHaveBeenCalledWith(
          "concordium-onboarding",
          "Ignoring a WalletConnect settings change until restart",
          { active: SETTINGS, requested: other },
        );
      });

      it("should keep the SignClient when onboarding reopens", async () => {
        const client1 = await setWalletConnect().getClient(SETTINGS, noopLogger);
        clearWalletConnect();
        const client2 = await setWalletConnect().getClient(SETTINGS, noopLogger);

        expect(client2).toBe(client1);
        expect(mockSignClientInit).toHaveBeenCalledTimes(1);
      });

      it("should not pick a session that an abandoned attempt approves late", async () => {
        const abandoned = createMockSession({
          topic: "abandoned",
          expiry: Math.floor(Date.now() / 1000) + 7200,
        });
        const current = createMockSession({ topic: "current" });
        let approveAbandoned: ((session: SessionTypes.Struct) => void) | undefined;
        mockConnect.mockResolvedValueOnce({
          uri: "wc:abandoned",
          approval: () => new Promise(resolve => (approveAbandoned = resolve)),
        });
        const pendingAbandoned = (
          await setWalletConnect().initiatePairing(
            "mainnet",
            CONCORDIUM_CHAIN_IDS.mainnet,
            SETTINGS,
            noopLogger,
          )
        ).approval();
        clearWalletConnect();

        const wc = setWalletConnect();
        await approveSessions(wc, current);
        approveAbandoned?.(abandoned);
        await pendingAbandoned;
        mockSessionGetAll.mockReturnValue([abandoned, current]);

        const session = await wc.getSession("mainnet");

        expect(session?.topic).toBe("current");
      });
    });

    describe("isSessionValid", () => {
      it("should return true for non-expired session", () => {
        const wc = new ConcordiumWalletConnect();
        const session = createMockSession({
          expiry: Math.floor(Date.now() / 1000) + 3600,
        });

        expect(wc.isSessionValid(session)).toBe(true);
      });

      it("should return false for expired session", () => {
        const wc = new ConcordiumWalletConnect();
        const session = createMockSession({
          expiry: Math.floor(Date.now() / 1000) - 3600,
        });

        expect(wc.isSessionValid(session)).toBe(false);
      });
    });

    describe("getSession", () => {
      it("should return null when no sessions exist", async () => {
        mockSessionGetAll.mockReturnValue([]);
        const wc = new ConcordiumWalletConnect();
        await wc.getClient(SETTINGS, noopLogger);

        const session = await wc.getSession("mainnet");

        expect(session).toBeNull();
      });

      it("should return session matching network", async () => {
        const mainnetSession = createMockSession({
          topic: "mainnet-session",
          namespaces: {
            ccd: {
              chains: [CONCORDIUM_CHAIN_IDS.mainnet],
              methods: [],
              events: [],
              accounts: [],
            },
          },
        });
        mockSessionGetAll.mockReturnValue([mainnetSession]);
        const wc = new ConcordiumWalletConnect();
        await approveSessions(wc, mainnetSession);

        const session = await wc.getSession("mainnet");

        expect(session?.topic).toBe("mainnet-session");
      });

      it("should ignore sessions not approved through this instance", async () => {
        mockSessionGetAll.mockReturnValue([createMockSession({ topic: "foreign" })]);
        const wc = new ConcordiumWalletConnect();
        await wc.getClient(SETTINGS, noopLogger);

        const session = await wc.getSession("mainnet");

        expect(session).toBeNull();
      });

      it("should return null when no session matches network", async () => {
        const testnetSession = createMockSession({
          topic: "testnet-session",
          namespaces: {
            ccd: {
              chains: [CONCORDIUM_CHAIN_IDS.testnet],
              methods: [],
              events: [],
              accounts: [],
            },
          },
        });
        mockSessionGetAll.mockReturnValue([testnetSession]);
        const wc = new ConcordiumWalletConnect();
        await approveSessions(wc, testnetSession);

        const session = await wc.getSession("mainnet");

        expect(session).toBeNull();
      });

      it("should filter out expired sessions", async () => {
        const expiredSession = createMockSession({
          topic: "expired",
          expiry: Math.floor(Date.now() / 1000) - 3600,
        });
        const validSession = createMockSession({
          topic: "valid",
          expiry: Math.floor(Date.now() / 1000) + 3600,
        });
        mockSessionGetAll.mockReturnValue([expiredSession, validSession]);
        const wc = new ConcordiumWalletConnect();
        await approveSessions(wc, expiredSession, validSession);

        const session = await wc.getSession("mainnet");

        expect(session?.topic).toBe("valid");
      });

      it("should return session with latest expiry", async () => {
        const olderSession = createMockSession({
          topic: "older",
          expiry: Math.floor(Date.now() / 1000) + 3600,
        });
        const newerSession = createMockSession({
          topic: "newer",
          expiry: Math.floor(Date.now() / 1000) + 7200,
        });
        mockSessionGetAll.mockReturnValue([olderSession, newerSession]);
        const wc = new ConcordiumWalletConnect();
        await approveSessions(wc, olderSession, newerSession);

        const session = await wc.getSession("mainnet");

        expect(session?.topic).toBe("newer");
      });

      it("should handle Testnet sessions", async () => {
        const testnetSession = createMockSession({
          topic: "testnet-session",
          namespaces: {
            ccd: {
              chains: [CONCORDIUM_CHAIN_IDS.testnet],
              methods: [],
              events: [],
              accounts: [],
            },
          },
        });
        mockSessionGetAll.mockReturnValue([testnetSession]);
        const wc = new ConcordiumWalletConnect();
        await approveSessions(wc, testnetSession);

        const session = await wc.getSession("testnet");

        expect(session?.topic).toBe("testnet-session");
      });
    });

    describe("disconnectAllSessions", () => {
      it("should return without initializing the client when none exists", async () => {
        const wc = new ConcordiumWalletConnect();

        await expect(wc.disconnectAllSessions()).resolves.toBeUndefined();

        expect(mockSignClientInit).not.toHaveBeenCalled();
        expect(mockDisconnect).not.toHaveBeenCalled();
      });

      it("should do nothing when no sessions exist", async () => {
        mockSessionGetAll.mockReturnValue([]);
        const wc = new ConcordiumWalletConnect();
        await wc.getClient(SETTINGS, noopLogger);

        await wc.disconnectAllSessions();

        expect(mockDisconnect).not.toHaveBeenCalled();
      });

      it("should disconnect all Concordium sessions", async () => {
        const sessions = [
          createMockSession({ topic: "session1" }),
          createMockSession({ topic: "session2" }),
        ];
        mockSessionGetAll.mockReturnValue(sessions);
        mockDisconnect.mockResolvedValue(undefined);
        const wc = new ConcordiumWalletConnect();
        await wc.getClient(SETTINGS, noopLogger);

        await wc.disconnectAllSessions();

        expect(mockDisconnect).toHaveBeenCalledTimes(2);
        expect(mockDisconnect).toHaveBeenCalledWith(
          expect.objectContaining({
            topic: "session1",
            reason: { code: 6000, message: "User disconnected all sessions" },
          }),
        );
      });

      it("should handle disconnect errors gracefully", async () => {
        const sessions = [createMockSession({ topic: "session1" })];
        mockSessionGetAll.mockReturnValue(sessions);
        mockDisconnect.mockRejectedValue(new Error("Disconnect failed"));
        const wc = new ConcordiumWalletConnect();
        await wc.getClient(SETTINGS, noopLogger);

        // Should not throw
        await expect(wc.disconnectAllSessions()).resolves.not.toThrow();
      });

      it("should log a failed disconnect through the pairing logger after onboarding reopens", async () => {
        mockSessionGetAll.mockReturnValue([createMockSession({ topic: "session1" })]);
        mockDisconnect.mockRejectedValue(new Error("Disconnect failed"));
        const logger = jest.fn();
        await setWalletConnect().getClient(SETTINGS, logger);
        clearWalletConnect();

        await setWalletConnect().disconnectAllSessions();

        expect(logger).toHaveBeenCalledWith(
          "concordium-onboarding",
          "Failed to disconnect Wallet Connect session session1",
          expect.any(Error),
        );
      });
    });

    describe("requestCreateAccount", () => {
      it("should throw without initializing the client when none exists", async () => {
        const wc = new ConcordiumWalletConnect();

        await expect(
          wc.requestCreateAccount({
            topic: "test-topic",
            chainId: CONCORDIUM_CHAIN_IDS.mainnet,
            params: { message: { publicKey: "aa".repeat(32), reason: "create account" } },
          }),
        ).rejects.toThrow("WalletConnect client is not initialized");

        expect(mockSignClientInit).not.toHaveBeenCalled();
      });

      it("should send create_account request", async () => {
        const mockResponse = {
          address: "3a9gh23nNY3kH4k3ajaCqAbM8rcbWMor2VhEzQ6qkn2r17UU7w",
        };
        mockRequest.mockResolvedValue(mockResponse);
        const wc = new ConcordiumWalletConnect();
        await wc.getClient(SETTINGS, noopLogger);

        const params = {
          topic: "test-topic",
          chainId: CONCORDIUM_CHAIN_IDS.mainnet,
          params: {
            message: {
              identityIndex: 0,
              credNumber: 0,
              ipIdentity: 1,
              publicKey: "aa".repeat(64),
              reason: "create account",
            },
          },
        };

        const result = await wc.requestCreateAccount(params);

        expect(result).toEqual(mockResponse);
        expect(mockRequest).toHaveBeenCalledWith({
          topic: "test-topic",
          chainId: CONCORDIUM_CHAIN_IDS.mainnet,
          request: {
            method: "create_account",
            params: {
              message: {
                identityIndex: 0,
                credNumber: 0,
                ipIdentity: 1,
                publicKey: "aa".repeat(64),
                reason: "create account",
              },
            },
          },
          expiry: 604800,
        });
      });
    });

    describe("initiatePairing", () => {
      it("should clean up expired pairings before connecting", async () => {
        const expiredPairing = {
          topic: "expired-pairing",
          expiry: Math.floor(Date.now() / 1000) - 3600,
        };
        mockPairingGetAll.mockReturnValue([expiredPairing]);
        mockPairingDelete.mockResolvedValue(undefined);
        mockConnect.mockResolvedValue({ uri: "wc:test", approval: jest.fn() });
        const wc = new ConcordiumWalletConnect();

        await wc.initiatePairing("mainnet", CONCORDIUM_CHAIN_IDS.mainnet, SETTINGS, noopLogger);

        expect(mockPairingDelete).toHaveBeenCalledWith("expired-pairing", {
          code: 6001,
          message: "Expired",
        });
      });

      it("should not delete non-expired pairings", async () => {
        const validPairing = {
          topic: "valid-pairing",
          expiry: Math.floor(Date.now() / 1000) + 3600,
        };
        mockPairingGetAll.mockReturnValue([validPairing]);
        mockConnect.mockResolvedValue({ uri: "wc:test", approval: jest.fn() });
        const wc = new ConcordiumWalletConnect();

        await wc.initiatePairing("mainnet", CONCORDIUM_CHAIN_IDS.mainnet, SETTINGS, noopLogger);

        expect(mockPairingDelete).not.toHaveBeenCalled();
      });

      it("should connect with correct namespaces", async () => {
        mockConnect.mockResolvedValue({ uri: "wc:test-uri", approval: jest.fn() });
        const wc = new ConcordiumWalletConnect();

        const result = await wc.initiatePairing(
          "mainnet",
          CONCORDIUM_CHAIN_IDS.mainnet,
          SETTINGS,
          noopLogger,
        );

        expect(result.uri).toBe("wc:test-uri");
        expect(mockConnect).toHaveBeenCalledWith({
          requiredNamespaces: {
            ccd: {
              methods: ["create_account"],
              chains: [CONCORDIUM_CHAIN_IDS.mainnet],
              events: [],
            },
          },
        });
      });

      it("should rethrow errors from connect", async () => {
        mockConnect.mockRejectedValue(new Error("Connect failed"));
        const wc = new ConcordiumWalletConnect();

        await expect(
          wc.initiatePairing("mainnet", CONCORDIUM_CHAIN_IDS.mainnet, SETTINGS, noopLogger),
        ).rejects.toThrow("Connect failed");
      });
    });
  });

  describe("setWalletConnect", () => {
    it("should create new instance", () => {
      const wc = setWalletConnect();

      expect(wc).toBeInstanceOf(ConcordiumWalletConnect);
    });

    it("should return same instance on subsequent calls", () => {
      const wc1 = setWalletConnect();
      const wc2 = setWalletConnect();

      expect(wc1).toBe(wc2);
    });
  });

  describe("getWalletConnect", () => {
    it("should return null when not initialized", () => {
      const wc = getWalletConnect();

      expect(wc).toBeNull();
    });

    it("should return instance after setWalletConnect", () => {
      setWalletConnect();
      const wc = getWalletConnect();

      expect(wc).toBeInstanceOf(ConcordiumWalletConnect);
    });
  });

  describe("clearWalletConnect", () => {
    it("should reset the wallet connect instance", () => {
      setWalletConnect();
      expect(getWalletConnect()).not.toBeNull();

      clearWalletConnect();
      expect(getWalletConnect()).toBeNull();
    });
  });
});
