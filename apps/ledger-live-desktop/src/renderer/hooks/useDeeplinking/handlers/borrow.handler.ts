import { getBorrowDeeplinkEntry } from "@features/platform-borrow";
import type { DeeplinkHandler } from "../types";

const BORROW_PATH = "/borrow";

export const borrowHandler: DeeplinkHandler<"borrow"> = (
  route,
  { navigate, currentPathname, currentLocationState },
) => {
  const isBorrowOpen = currentPathname.startsWith(BORROW_PATH);
  const returnTo = isBorrowOpen
    ? (currentLocationState as { returnTo?: string } | null)?.returnTo
    : currentPathname;

  navigate(
    BORROW_PATH,
    { ...getBorrowDeeplinkEntry(route.query), returnTo, openId: String(Date.now()) },
    route.search,
  );
};
