import React from "react";
import { Spinner } from "@ledgerhq/lumen-ui-react";
import { DisclaimerRaw } from "@ledgerhq/live-common/wallet-api/react/types";
import { FullCard } from "../../Card";
import { NoResult } from "./NoResult";
import { Search } from "../../../hooks";

export function Result({
  search,
  disclaimer,
}: {
  search: Pick<Search, "result" | "input" | "isSearching">;
  disclaimer: Pick<DisclaimerRaw, "onSelect">;
}) {
  if (search.isSearching) {
    return (
      <div className="flex h-[400px] items-center justify-center">
        <Spinner size={48} />
      </div>
    );
  }

  if (!!search.input.length && !search.result.length) {
    return <NoResult input={search.input} />;
  }

  return (
    <div className="grid grid-cols-3 gap-16">
      {search.result.map(m => (
        <FullCard key={m.id} manifest={m} onClick={disclaimer.onSelect} />
      ))}
    </div>
  );
}
