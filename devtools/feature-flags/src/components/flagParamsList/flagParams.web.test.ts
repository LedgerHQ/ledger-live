import { isActiveFlagParam, listFlagParams } from "./flagParams";

describe("listFlagParams", () => {
  it("lists one entry per param, in the order of the flag", () => {
    const params = listFlagParams(
      { enabled: true, params: { analyticsBanner: true, excludedCurrencyIds: ["ripple"] } },
      undefined,
    );

    expect(params.map(param => param.key)).toEqual(["analyticsBanner", "excludedCurrencyIds"]);
  });

  it.each([
    [true, "on", "true"],
    [false, "off", "false"],
    [["ripple", "tron"], "value", '["ripple","tron"]'],
    ["v2", "value", "v2"],
    [3, "value", "3"],
    [[], "empty", "[]"],
    ["", "empty", ""],
    [{}, "empty", "{}"],
    [null, "empty", "null"],
  ])("reads %p as %s", (value, state, text) => {
    const [param] = listFlagParams({ enabled: true, params: { key: value } }, undefined);

    expect(param).toMatchObject({ state, text });
  });

  it("flags the params whose value differs from the default", () => {
    const params = listFlagParams(
      { enabled: true, params: { kept: ["a"], changed: true, added: 1 } },
      { enabled: false, params: { kept: ["a"], changed: false } },
    );

    expect(params.map(param => [param.key, param.differsFromDefault])).toEqual([
      ["kept", false],
      ["changed", true],
      ["added", true],
    ]);
  });

  it.each([
    ["no params", { enabled: true }],
    ["params that are not an object", { enabled: true, params: ["a"] }],
    ["a value that is not a flag", "enabled"],
  ])("returns nothing for %s", (_, flag) => {
    expect(listFlagParams(flag, undefined)).toEqual([]);
  });
});

describe("isActiveFlagParam", () => {
  it("counts the params that are on or hold a value", () => {
    const params = listFlagParams(
      { enabled: true, params: { on: true, off: false, list: ["a"], empty: [] } },
      undefined,
    );

    expect(params.filter(isActiveFlagParam).map(param => param.key)).toEqual(["on", "list"]);
  });
});
