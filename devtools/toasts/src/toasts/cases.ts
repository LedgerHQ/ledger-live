import { toast } from "@ledgerhq/lumen-ui-react";
import type { ToastsToolProps } from "../types";

export type ToastCase = Readonly<{
  id: string;
  label: string;
  description: string;
  tag: string;
  run: () => void;
  unavailableReason?: string | null;
}>;

export type ToastCaseGroup = Readonly<{
  id: string;
  title: string;
  cases: readonly ToastCase[];
}>;

const SLOW_MS = 2000;
const QUEUED_TOASTS = 5;

const wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

function showUpdatedToast() {
  const { id } = toast.loading({ title: "Syncing accounts…" });
  setTimeout(
    () => toast.update(id, { appearance: "success", loading: false, title: "Accounts synced" }),
    SLOW_MS,
  );
}

function showQueuedToasts() {
  for (let index = 1; index <= QUEUED_TOASTS; index += 1) {
    toast.info({ title: `Queued toast ${index} of ${QUEUED_TOASTS}`, duration: 0 });
  }
}

export const getToastCaseGroups = ({ broadcast }: ToastsToolProps): readonly ToastCaseGroup[] => [
  {
    id: "app",
    title: "Toasts the app shows",
    cases: [
      {
        id: "broadcast",
        label: "Transaction sent",
        tag: "Stays, action",
        description:
          "The real toast of Wallet API and live apps. View details opens the drawer of one of your operations.",
        run: broadcast.onShow,
        unavailableReason: broadcast.unavailableReason,
      },
      {
        id: "developer-mode",
        label: "Developer mode on",
        tag: "5s",
        description: "Success with the title only, closes after 5 seconds.",
        run: () => toast.success({ title: "You are now a developer!" }),
      },
    ],
  },
  {
    id: "appearances",
    title: "Appearances",
    cases: [
      {
        id: "info",
        tag: "5s",
        label: "Info",
        description: "Closes after 5 seconds.",
        run: () => toast.info({ title: "A new version is available" }),
      },
      {
        id: "success",
        tag: "5s",
        label: "Success",
        description: "Closes after 5 seconds.",
        run: () => toast.success({ title: "Address copied" }),
      },
      {
        id: "warning",
        tag: "Stays",
        label: "Warning",
        description: "Stays until closed.",
        run: () => toast.warning({ title: "The network is slow" }),
      },
      {
        id: "error",
        tag: "Stays",
        label: "Error",
        description: "Stays until closed.",
        run: () => toast.error({ title: "Could not broadcast the transaction" }),
      },
      {
        id: "loading",
        tag: "Stays",
        label: "Loading",
        description: "Spinner, stays until dismissed.",
        run: () => toast.loading({ title: "Syncing accounts…" }),
      },
    ],
  },
  {
    id: "behaviour",
    title: "Behaviour",
    cases: [
      {
        id: "short",
        tag: "2s",
        label: "Closes in 2 seconds",
        description: "Custom duration.",
        run: () => toast.info({ title: "Gone in 2 seconds", duration: SLOW_MS }),
      },
      {
        id: "persistent",
        tag: "Stays",
        label: "Stays until closed",
        description: "Duration 0 on an info toast.",
        run: () => toast.info({ title: "I stay until you close me", duration: 0 }),
      },
      {
        id: "not-dismissible",
        tag: "3s",
        label: "No close button",
        description: "Not dismissible, closes after 3 seconds.",
        run: () =>
          toast.info({ title: "No close button here", duration: 3000, dismissible: false }),
      },
      {
        id: "long-title",
        tag: "Stays",
        label: "Long title",
        description: "Wraps over five lines, then truncates.",
        run: () =>
          toast.info({
            title:
              "This is a very long toast title written to check how the text wraps across several lines. ".repeat(
                4,
              ),
            duration: 0,
          }),
      },
      {
        id: "error-action",
        tag: "Stays, action",
        label: "Error with action",
        description: "Pressing Retry does not close the toast.",
        run: () =>
          toast.error({
            title: "Broadcast failed",
            action: { label: "Retry", onAction: () => toast.success({ title: "Retry started" }) },
          }),
      },
    ],
  },
  {
    id: "lifecycle",
    title: "Lifecycle",
    cases: [
      {
        id: "update",
        tag: "2s, updates",
        label: "Loading, then done",
        description: "Updates the same toast after 2 seconds.",
        run: showUpdatedToast,
      },
      {
        id: "promise-success",
        tag: "2s",
        label: "Promise resolves",
        description: "Loading, then success after 2 seconds.",
        run: () => {
          toast.promise(wait(SLOW_MS), {
            loading: { title: "Sending…" },
            success: { title: "Sent" },
            error: { title: "Failed" },
          });
        },
      },
      {
        id: "promise-failure",
        tag: "2s",
        label: "Promise rejects",
        description: "Loading, then error after 2 seconds.",
        run: () => {
          toast.promise(
            wait(SLOW_MS).then(() => Promise.reject(new Error("Rejected"))),
            {
              loading: { title: "Sending…" },
              success: { title: "Sent" },
              error: { title: "Failed to send" },
            },
          );
        },
      },
      {
        id: "queue",
        tag: "Stays, ×5",
        label: "Fill the queue",
        description: "Five persistent toasts. Three show, the rest wait.",
        run: showQueuedToasts,
      },
    ],
  },
];
