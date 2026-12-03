import { createBorrowEntryOpenId, getBorrowDeeplinkEntry } from "@features/platform-borrow";
import type { DeeplinkHandler } from "../types";

const BORROW_PATH = "/borrow";

export const borrowHandler: DeeplinkHandler<"borrow"> = (route, { navigate, currentPathname }) => {
  const entry = getBorrowDeeplinkEntry(route.query);
  const isBorrowOpen = currentPathname.startsWith(BORROW_PATH);
  navigate(
    BORROW_PATH,
    {
      ...entry,
      openId: createBorrowEntryOpenId(entry),
      returnTo: isBorrowOpen ? undefined : currentPathname,
    },
    route.search,
  );
};
