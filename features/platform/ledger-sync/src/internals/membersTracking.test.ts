import { fakeKeyRingClient } from "@features/platform-key-ring/testing";
import { fakeStream } from "../__tests__/fixtures";
import { membersArgOf } from "./api";
import {
  LedgerSyncRequestIdSchema,
  membersLoadingOf,
  startMembersTracking,
  trackMembersCompletion,
} from "./membersTracking";

const id = (value: string) => LedgerSyncRequestIdSchema.parse(value);
const client = fakeKeyRingClient({ getStream: () => fakeStream() });
const arg = membersArgOf(client, fakeStream().ref);
const otherArg = membersArgOf(client, fakeStream("other-root").ref);

describe("trackMembersCompletion", () => {
  it("should not count a request that completed before the first read", () => {
    const tracking = startMembersTracking(arg, { requestId: id("cached"), isFetching: false });

    expect(
      trackMembersCompletion(tracking, arg, { requestId: id("cached"), isFetching: false }),
    ).toBe(tracking);
  });

  it("should count the request in flight at the first read, once it completes", () => {
    const tracking = startMembersTracking(arg, { requestId: id("joined"), isFetching: true });

    expect(
      trackMembersCompletion(tracking, arg, { requestId: id("joined"), isFetching: true }),
    ).toBe(tracking);
    expect(
      trackMembersCompletion(tracking, arg, { requestId: id("joined"), isFetching: false }),
    ).toMatchObject({ completed: true });
  });

  it("should count the request that began after the first read", () => {
    const tracking = startMembersTracking(arg, { requestId: id("cached"), isFetching: false });

    const refetching = trackMembersCompletion(tracking, arg, {
      requestId: id("after-mount"),
      isFetching: true,
    });
    const completed = trackMembersCompletion(refetching, arg, {
      requestId: id("after-mount"),
      isFetching: false,
    });

    expect(refetching.completed).toBe(false);
    expect(completed.completed).toBe(true);
  });

  it("should count the first request of a hook that read no request", () => {
    const tracking = startMembersTracking(arg, { isFetching: false });

    expect(
      trackMembersCompletion(tracking, arg, { requestId: id("first"), isFetching: false })
        .completed,
    ).toBe(true);
  });

  it("should not decide anything on a request that has no id yet", () => {
    const tracking = startMembersTracking(arg, { isFetching: true });

    expect(trackMembersCompletion(tracking, arg, { isFetching: false })).toBe(tracking);
  });

  it("should keep a completion through the refetches", () => {
    const completed = trackMembersCompletion(
      startMembersTracking(arg, { isFetching: false }),
      arg,
      { requestId: id("first"), isFetching: false },
    );

    const refetching = trackMembersCompletion(completed, arg, {
      requestId: id("second"),
      isFetching: true,
    });

    expect(refetching.completed).toBe(true);
    expect(refetching).toBe(completed);
  });

  it("should start over for another argument", () => {
    const completed = trackMembersCompletion(
      startMembersTracking(arg, { isFetching: false }),
      arg,
      { requestId: id("first"), isFetching: false },
    );

    const other = trackMembersCompletion(completed, otherArg, {
      requestId: id("cached-other"),
      isFetching: false,
    });

    expect(other).toMatchObject({ arg: otherArg, requestId: id("cached-other"), completed: false });
  });

  it("should join a request in flight when the argument changes", () => {
    const completed = trackMembersCompletion(
      startMembersTracking(arg, { isFetching: false }),
      arg,
      { requestId: id("first"), isFetching: false },
    );

    const joined = trackMembersCompletion(completed, otherArg, {
      requestId: id("other"),
      isFetching: true,
    });
    const done = trackMembersCompletion(joined, otherArg, {
      requestId: id("other"),
      isFetching: false,
    });

    expect(joined.completed).toBe(false);
    expect(done.completed).toBe(true);
  });
});

describe("trackMembersCompletion with a rebuilt argument", () => {
  it("should keep the completion when the argument is a new object for the same client and stream", () => {
    const completed = trackMembersCompletion(
      startMembersTracking(arg, { isFetching: false }),
      arg,
      {
        requestId: id("first"),
        isFetching: false,
      },
    );
    const sameEntry = membersArgOf(client, { ...fakeStream().ref });

    expect(
      trackMembersCompletion(completed, sameEntry, { requestId: id("first"), isFetching: false })
        .completed,
    ).toBe(true);
  });
});

describe("membersLoadingOf", () => {
  const idle = { hasData: false, hasError: false, isFetching: false, isOnline: true };

  it("should be pending and loading while the first fetch runs", () => {
    expect(membersLoadingOf({ ...idle, isFetching: true })).toEqual({
      isPending: true,
      isLoading: true,
      isFetching: true,
    });
  });

  it("should be pending, not loading, while a fetch waits for the network", () => {
    expect(membersLoadingOf({ ...idle, isFetching: true, isOnline: false })).toEqual({
      isPending: true,
      isLoading: false,
      isFetching: false,
    });
  });

  it("should not be pending with a list or with a failure", () => {
    expect(membersLoadingOf({ ...idle, hasData: true }).isPending).toBe(false);
    expect(membersLoadingOf({ ...idle, hasError: true }).isPending).toBe(false);
  });

  it("should fetch without loading when it refreshes a list", () => {
    expect(membersLoadingOf({ ...idle, hasData: true, isFetching: true })).toEqual({
      isPending: false,
      isLoading: false,
      isFetching: true,
    });
  });
});
