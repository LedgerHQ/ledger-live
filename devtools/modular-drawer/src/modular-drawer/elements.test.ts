import { ELEMENT_GROUPS, NO_ELEMENT, toLabel, toOptions } from "./elements";

describe("elements", () => {
  it("labels no element as Undefined", () => {
    expect(toLabel(NO_ELEMENT)).toBe("Undefined");
  });

  it("splits a camel case value into words", () => {
    expect(toLabel("numberOfAccountsAndApy")).toBe("Number Of Accounts And Apy");
    expect(toLabel("apy")).toBe("Apy");
  });

  it("pairs each value with its label", () => {
    expect(toOptions(["balance", NO_ELEMENT])).toEqual([
      { value: "balance", label: "Balance" },
      { value: NO_ELEMENT, label: "Undefined" },
    ]);
  });

  it("lets every group pick no element", () => {
    expect(ELEMENT_GROUPS.map(group => group.values[0])).toEqual([
      NO_ELEMENT,
      NO_ELEMENT,
      NO_ELEMENT,
      NO_ELEMENT,
    ]);
  });
});
