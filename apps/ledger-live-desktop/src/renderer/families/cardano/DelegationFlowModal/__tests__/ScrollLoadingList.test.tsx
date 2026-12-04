import React from "react";
import { render, screen } from "tests/testSetup";
import type { StakePool } from "@ledgerhq/live-common/families/cardano/staking";
import ScrollLoadingList from "../ScrollLoadingList";

const pools = (count: number): StakePool[] =>
  Array.from({ length: count }, (_, i) => ({
    poolId: `pool-${i}`,
    name: `Pool ${i}`,
    ticker: `P${i}`,
    website: "",
    cost: "0",
    margin: "0",
    pledge: "0",
    liveStake: "0",
    retiredEpoch: 0,
  }));

function renderList(data: StakePool[]) {
  render(
    <ScrollLoadingList
      data={data}
      renderItem={pool => <div key={pool.poolId} data-testid="pool-row" />}
      noResultPlaceholder={null}
      fetchPoolsFromNextPage={jest.fn()}
      search=""
      isPaginating={false}
    />,
  );
}

describe("Cardano ScrollLoadingList", () => {
  it("should show at least one buffer of rows when the first page is barely above it", () => {
    renderList(pools(22));

    expect(screen.getAllByTestId("pool-row")).toHaveLength(20);
  });

  it("should hold the last buffer back on a long list", () => {
    renderList(pools(104));

    expect(screen.getAllByTestId("pool-row")).toHaveLength(84);
  });
});
