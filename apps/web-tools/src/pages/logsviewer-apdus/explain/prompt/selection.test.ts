import { HEAD_ITEMS, MAX_ITEMS, TAIL_ITEMS } from "./limits";
import { buildUserTurn, planItems, serialiseSelection } from "./selection";

describe("planItems", () => {
  it("should keep every item up to the limit", () => {
    expect(planItems(MAX_ITEMS)).toEqual({
      kept: Array.from({ length: MAX_ITEMS }, (_, index) => index),
      omitted: [],
    });
    expect(planItems(0)).toEqual({ kept: [], omitted: [] });
  });

  it("should keep the first 30 and the last 10 items above the limit", () => {
    const plan = planItems(MAX_ITEMS + 1);
    expect(plan.kept).toHaveLength(HEAD_ITEMS + TAIL_ITEMS);
    expect(plan.kept.slice(0, 2)).toEqual([0, 1]);
    expect(plan.kept.slice(HEAD_ITEMS - 1, HEAD_ITEMS + 1)).toEqual([29, 31]);
    expect(plan.kept.at(-1)).toBe(MAX_ITEMS);
    expect(plan.omitted).toEqual([30]);
  });
});

describe("serialiseSelection", () => {
  it("should indent JSON by one space and keep key order", () => {
    expect(serialiseSelection({ b: 1, a: [true, null] })).toBe(
      '{\n "b": 1,\n "a": [\n  true,\n  null\n ]\n}',
    );
  });
});

describe("buildUserTurn", () => {
  it("should wrap the selection and end with the ask", () => {
    expect(buildUserTurn("{}", { exchanges: 3, items: 2, truncation: null })).toBe(
      "<selection>\n{}\n</selection>\nExplain the selected exchanges: 3 exchanges in 2 items.",
    );
  });

  it("should say which items the limit left out", () => {
    expect(
      buildUserTurn("{}", {
        exchanges: 60,
        items: 45,
        truncation: { omittedItems: 5, omittedExchanges: 9, after: 30, before: 36 },
      }),
    ).toBe(
      "<selection>\n{}\n</selection>\nExplain the selected exchanges: 60 exchanges in 45 items. 5 items (9 exchanges) between G30 and G36 were left out by the limit of 40 items per request.",
    );
  });
});
