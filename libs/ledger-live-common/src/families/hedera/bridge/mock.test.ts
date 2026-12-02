import { firstValueFrom } from "rxjs";
import { setEnv } from "@shared/env";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { getAccountBridge } from "../../../bridge";
import { genAccount } from "../../../mock/account";

describe("Hedera mock bridge", () => {
  beforeEach(() => setEnv("MOCK", "true"));
  afterEach(() => setEnv("MOCK", "false"));

  it("should serve a generated Hedera account without the network", async () => {
    const account = genAccount("hedera", { currency: getCryptoCurrencyById("hedera") });
    const bridge = await getAccountBridge(account);

    const updater = await firstValueFrom(bridge.sync(account, { paginationConfig: {} }));

    expect(updater(account).currency.id).toBe("hedera");
  });
});
