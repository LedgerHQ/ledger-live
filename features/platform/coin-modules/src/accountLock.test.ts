import { AccountUUIDSchema } from "@domain/entity-account";
import { createAccountLock } from "./accountLock";

const ACCOUNT = AccountUUIDSchema.parse("00000000-0000-5000-8000-000000000001");
const OTHER_ACCOUNT = AccountUUIDSchema.parse("00000000-0000-5000-8000-000000000002");

const flushPromises = () => new Promise(resolve => setImmediate(resolve));

function controlledTask(name: string, events: string[]) {
  let finish!: () => void;
  const finished = new Promise<void>(resolve => {
    finish = resolve;
  });
  const task = async () => {
    events.push(`${name}:start`);
    await finished;
    events.push(`${name}:end`);
    return name;
  };
  return { task, finish };
}

describe("createAccountLock", () => {
  it("starts the second task of an account once the first one is done", async () => {
    const lock = createAccountLock();
    const events: string[] = [];
    const first = controlledTask("first", events);
    const second = controlledTask("second", events);
    second.finish();

    const results = Promise.all([lock.run(ACCOUNT, first.task), lock.run(ACCOUNT, second.task)]);
    await flushPromises();
    expect(events).toEqual(["first:start"]);

    first.finish();
    expect(await results).toEqual(["first", "second"]);
    expect(events).toEqual(["first:start", "first:end", "second:start", "second:end"]);
  });

  it("runs the tasks of two accounts in parallel", async () => {
    const lock = createAccountLock();
    const events: string[] = [];
    const one = controlledTask("one", events);
    const other = controlledTask("other", events);

    const results = Promise.all([lock.run(ACCOUNT, one.task), lock.run(OTHER_ACCOUNT, other.task)]);
    await flushPromises();
    expect(events).toEqual(["one:start", "other:start"]);

    one.finish();
    other.finish();
    expect(await results).toEqual(["one", "other"]);
  });

  it("rejects a failed task to its caller only, and runs the next one", async () => {
    const lock = createAccountLock();
    const failed = lock.run(ACCOUNT, () => Promise.reject(new Error("refresh failed")));
    const next = lock.run(ACCOUNT, async () => "next");

    await expect(failed).rejects.toThrow("refresh failed");
    await expect(next).resolves.toBe("next");
  });

  it("runs a task queued after the account became idle", async () => {
    const lock = createAccountLock();
    await lock.run(ACCOUNT, async () => "first");
    await flushPromises();

    await expect(lock.run(ACCOUNT, async () => "later")).resolves.toBe("later");
  });
});
