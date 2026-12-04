import { use } from "react";
import { useDispatch } from "react-redux";
import type { CoinUI } from "./contract";
import { emptyCoinUIPromise, isCoinUIPromise, resolveCoinUI } from "./internals";

/** The coin UI of a family, suspending while it loads; empty without a family, for a family that has none, or without the middleware. */
export function useCoinUI(family: string | undefined): CoinUI {
  const dispatch = useDispatch();
  const answer = family === undefined ? undefined : dispatch(resolveCoinUI(family));
  return use(isCoinUIPromise(answer) ? answer : emptyCoinUIPromise);
}
