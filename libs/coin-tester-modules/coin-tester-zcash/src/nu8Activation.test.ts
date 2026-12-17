// Test seam (must be registered before any other module transitively loads
// @ledgerhq/coin-zcash/network/ZCash). See zcashClientTestSeam.ts.
jest.mock("@ledgerhq/coin-zcash/network/ZCash", () => require("./zcashClientTestSeam"));

import console from "console";
import { getChainTip } from "@ledgerhq/zcash-utils";
import {
  ACCOUNT_INDEX,
  MIN_VALIDITY_BLOCKS,
  capturedGlobal,
  createActivationHarness,
} from "./activationHarness";
import { getBlockCount } from "./helpers";
import { killRegtestNode, ZAINO_GRPC_URL } from "./regtestNode";
import { clearCapturedPcztHex, getCapturedPcztHex } from "./zcashClientTestSeam";

global.console = console;
// Same budget as scenarii.test.ts: a cold zaino build alone takes ~25 minutes.
jest.setTimeout(50 * 60 * 1000);

// The builder refuses an NU8 schedule without NU7, so NU7 is scheduled too. It is active from
// the first blocks, so the crossing under test is the one into NU8 and the
// expiry delta is already the post-NU7 one on both sides of it.
const NU7_ACTIVATION_HEIGHT = 3;
// Low enough that the whole test stays a few hundred blocks long, high enough
// to leave room for the coinbase to mature (100 blocks) before the crossing.
const NU8_ACTIVATION_HEIGHT = 140;

// Consensus branch ids, from zcash_protocol's `BranchId`.
const NU7_BRANCH_ID = 0x77190ad9;
const NU8_BRANCH_ID = 0x42e13092;

// Default transaction expiry delta, from zcash_primitives' builder: 3 x 40
// blocks from NU7 on, which keeps the ~50 minutes of validity at the 25-second
// block spacing (ZIP 218, "Default expiry delta").
const DEFAULT_EXPIRY_DELTA = 120;

describe("NU8 activation on regtest", () => {
  const chain = createActivationHarness();

  beforeAll(() => chain.start({ nu7: NU7_ACTIVATION_HEIGHT, nu8: NU8_ACTIVATION_HEIGHT }));

  afterAll(() => chain.stop());

  it("caps the expiry one block below NU8 and signs for the previous branch id", async () => {
    const target = (await getBlockCount()) + 1;
    // Without the cap the expiry would land past the activation height.
    expect(target + DEFAULT_EXPIRY_DELTA).toBeGreaterThanOrEqual(NU8_ACTIVATION_HEIGHT);

    const signedOperation = await chain.prepareAndSign();

    const global = capturedGlobal();
    expect(global.consensusBranchId).toBe(NU7_BRANCH_ID);
    expect(global.expiryHeight).toBe(NU8_ACTIVATION_HEIGHT - 1);

    const previous = chain.getAccount();
    const mined = await chain.broadcastAndMine(signedOperation);
    expect(mined.height).toBeDefined();
    expect(mined.expiryheight).toBe(NU8_ACTIVATION_HEIGHT - 1);
    expect(mined.expiryheight).toBeLessThan(NU8_ACTIVATION_HEIGHT);

    await chain.syncAndAssertSendDebit(previous);
  });

  it("still signs when the capped expiry leaves exactly the minimum validity", async () => {
    // Capped expiry (NU8 - 1) == target + MIN_VALIDITY_BLOCKS.
    const lastAcceptedTarget = NU8_ACTIVATION_HEIGHT - 1 - MIN_VALIDITY_BLOCKS;
    await chain.mineUntilTip(lastAcceptedTarget - 1);
    await chain.syncAccount();

    // Craft and sign only: nothing is broadcast, the UTXOs stay unspent.
    await chain.prepareAndSign();
    expect(capturedGlobal().expiryHeight).toBe(NU8_ACTIVATION_HEIGHT - 1);
  });

  it("refuses to craft once the capped expiry leaves less than the minimum validity", async () => {
    await chain.mine(1);
    await chain.syncAccount();
    expect((await getBlockCount()) + 1 + MIN_VALIDITY_BLOCKS).toBe(NU8_ACTIVATION_HEIGHT);

    clearCapturedPcztHex(ACCOUNT_INDEX);
    await expect(chain.prepareAndSign()).rejects.toThrow(/expiry too close to activation/);
    // The refusal happens before any PCZT exists, so nothing was handed to the signer.
    expect(() => getCapturedPcztHex(ACCOUNT_INDEX)).toThrow(/No PCZT hex captured/);
  });

  it("keeps zaino following zebra across the activation height", async () => {
    await chain.mineUntilTip(NU8_ACTIVATION_HEIGHT + 5);

    const zebraTip = await getBlockCount();
    expect(zebraTip).toBeGreaterThan(NU8_ACTIVATION_HEIGHT);
    expect(await getChainTip(ZAINO_GRPC_URL)).toBe(zebraTip);
  });

  it("signs for NU8 with the 120-block default expiry delta after activation", async () => {
    await chain.syncAccount();
    const previous = chain.getAccount();
    const target = (await getBlockCount()) + 1;
    expect(target).toBeGreaterThan(NU8_ACTIVATION_HEIGHT);

    const signedOperation = await chain.prepareAndSign();

    const global = capturedGlobal();
    expect(global.consensusBranchId).toBe(NU8_BRANCH_ID);
    expect(global.expiryHeight).toBe(target + DEFAULT_EXPIRY_DELTA);

    const mined = await chain.broadcastAndMine(signedOperation);
    expect(mined.height).toBeGreaterThanOrEqual(NU8_ACTIVATION_HEIGHT);
    expect(mined.expiryheight).toBe(target + DEFAULT_EXPIRY_DELTA);

    await chain.syncAndAssertSendDebit(previous);

    // The whole test stays a short chain: no retention, peer or reorg window is reached.
    expect(await getBlockCount()).toBeLessThan(200);
  });
});

["exit", "SIGINT", "SIGQUIT", "SIGTERM", "SIGUSR1", "SIGUSR2", "uncaughtException"].forEach(e =>
  process.on(e, () => {
    killRegtestNode().catch(() => {});
  }),
);
