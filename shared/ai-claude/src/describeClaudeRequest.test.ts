import { describeClaudeRequest } from "./describeClaudeRequest";
import { clientOptions } from "./internals/clientOptions";
import { requestParams } from "./internals/requestParams";

describe("describeClaudeRequest", () => {
  it("should describe the model, output limit, host and fallbacks that a call sends", () => {
    expect(describeClaudeRequest()).toEqual({
      model: "claude-opus-5-5",
      maxOutputTokens: 64000,
      host: "api.anthropic.com",
      serverSideFallbacks: true,
    });
  });

  it("should read the facts from the request a call builds", () => {
    const params = requestParams({ system: ["part"], prompt: "ask", effort: "low" });
    const facts = describeClaudeRequest();
    expect(facts.model).toBe(params.model);
    expect(facts.maxOutputTokens).toBe(params.max_tokens);
    expect(params.fallbacks).toBe("default");
    expect(`https://${facts.host}`).toBe(clientOptions("key").baseURL);
  });
});
