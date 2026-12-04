import { setupServer } from "msw/node";
import { AGENT_INTENT_MOCK_BFF_URL } from "LLM/features/AgentIntent/agentIntentBffUrl";
import { agentIntents } from "./data";
import handlers from "./handler";

const server = setupServer(...handlers);
const [sendSol, , sendEth] = agentIntents;

const post = (intentId: string, step: "craft" | "signature" | "reject") =>
  fetch(`${AGENT_INTENT_MOCK_BFF_URL}/v1/intents/${intentId}/${step}`, { method: "POST" });

const readStatus = async (intentId: string) => {
  const response = await fetch(`${AGENT_INTENT_MOCK_BFF_URL}/v1/intents/${intentId}`);
  return (await response.json()).status;
};

beforeAll(() => server.listen());
afterEach(() => {
  server.resetHandlers();
  jest.useRealTimers();
});
afterAll(() => server.close());

describe("agent intent mock BFF write routes", () => {
  it("should craft an EVM or a Solana transaction after the intent's network", async () => {
    const evm = await (await post(sendEth.id, "craft")).json();
    const solana = await (await post(sendSol.id, "craft")).json();

    expect(evm.rawTransaction.startsWith("0x")).toBe(true);
    expect(solana.rawTransaction.startsWith("0x")).toBe(false);
    expect(await readStatus(sendEth.id)).toBe("crafted");
  });

  it("should take a signature and settle the broadcast later", async () => {
    jest.useFakeTimers({ doNotFake: ["nextTick", "setImmediate", "queueMicrotask"] });

    const receipt = await (await post(sendEth.id, "signature")).json();
    expect(receipt.transactionId).toEqual(expect.any(String));
    expect(await readStatus(sendEth.id)).toBe("broadcast");

    jest.advanceTimersByTime(3_000);
    expect(await readStatus(sendEth.id)).toBe("success");
  });

  it("should reject an intent", async () => {
    const response = await post(sendSol.id, "reject");

    expect(response.status).toBe(204);
    expect(await readStatus(sendSol.id)).toBe("rejected");
  });

  it("should answer 404 for an unknown intent", async () => {
    const response = await post("019ac3e2-0000-7000-8000-000000000000", "craft");

    expect(response.status).toBe(404);
  });
});
