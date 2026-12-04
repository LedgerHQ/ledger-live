import { use } from "react";
import { useDispatch } from "react-redux";
import type { CoinUIHost } from "./contract";
import { CoinUIHostMissingError } from "./errors";
import { getCoinUIHost, isCoinUIHostPromise } from "./internals";

/** The app's host, suspending while it loads. A slot calls its hooks (`useFormatAmount`, `useNavigate`...) like any other hook. */
export function useCoinUIHost(): CoinUIHost {
  const dispatch = useDispatch();
  const answer = dispatch(getCoinUIHost());
  if (!isCoinUIHostPromise(answer)) throw new CoinUIHostMissingError();
  return use(answer);
}
