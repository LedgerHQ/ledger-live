import type { AccountContext } from "@domain/entity-account-context";
import { addDiscoveredAccounts, type DiscoveredAccountToAdd } from "./addDiscoveredAccounts";

type Descriptor = { key: string };

const discovered = (key: string, context?: AccountContext): DiscoveredAccountToAdd<Descriptor> => ({
  descriptor: { key },
  context,
});

describe("addDiscoveredAccounts", () => {
  it("should add the accounts the wallet does not hold", async () => {
    const add = jest.fn();
    const sync = jest.fn(async (account: DiscoveredAccountToAdd<Descriptor>) => ({
      id: account.descriptor.key,
    }));

    await addDiscoveredAccounts([discovered("a"), discovered("b")], {
      sync,
      isHeld: () => false,
      add,
    });

    expect(add).toHaveBeenCalledWith([{ id: "a" }, { id: "b" }]);
  });

  it("should pass the completion context to the sync", async () => {
    const sync = jest.fn(async () => ({ id: "a" }));
    const context = { viewKey: "secret" };

    await addDiscoveredAccounts([discovered("a", context)], {
      sync,
      isHeld: () => false,
      add: () => undefined,
    });

    expect(sync).toHaveBeenCalledWith(discovered("a", context));
  });

  it("should add the synced accounts and throw when another sync fails", async () => {
    const add = jest.fn();

    await expect(
      addDiscoveredAccounts([discovered("a"), discovered("b")], {
        sync: async account =>
          account.descriptor.key === "b" ? { id: "b" } : Promise.reject(new Error("network down")),
        isHeld: () => false,
        add,
      }),
    ).rejects.toThrow("1 of 2 not synced: Error: network down");

    expect(add).toHaveBeenCalledWith([{ id: "b" }]);
  });

  it("should not add an account the wallet already holds", async () => {
    const add = jest.fn();

    await addDiscoveredAccounts([discovered("a")], {
      sync: async () => ({ id: "replacement" }),
      isHeld: () => true,
      add,
    });

    expect(add).not.toHaveBeenCalled();
  });
});
