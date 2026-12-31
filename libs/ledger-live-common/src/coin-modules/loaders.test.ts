import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { registerAllCoins } from "./load-all-coins";
import { hasLocalApi, isCurrencySupported, localApiServesAccountData } from "./registry";
import { coinModuleLoaders } from "./loaders";

describe("coinModuleLoaders smoke test", () => {
  for (const loader of coinModuleLoaders) {
    const entries = Object.entries(loader).flatMap(([k, fn]) =>
      k !== "family" && typeof fn === "function" ? [[k, fn] as const] : [],
    );
    for (const [method, fn] of entries) {
      it(`${loader.family}.${method}`, () => {
        expect(() => fn()).not.toThrow();
      });
    }
  }

  it("registers the Cosmos signer", () => {
    const loader = coinModuleLoaders.find(({ family }) => family === "cosmos");

    expect(loader?.loadSigner).toBeDefined();
  });
});

describe("gonka registration", () => {
  it("registers gonka as a supported cosmos currency", () => {
    const cosmosLoader = coinModuleLoaders.find(loader => loader.family === "cosmos");

    expect(cosmosLoader?.supportedCoins).toContain("gonka");
  });

  it("is a supported currency once all coins are registered", () => {
    registerAllCoins();

    expect(isCurrencySupported(getCryptoCurrencyById("gonka"))).toBe(true);
  });

  it("resolves to the cosmos family", () => {
    registerAllCoins();

    expect(getCryptoCurrencyById("gonka").family).toBe("cosmos");
  });
});

describe("alpen_testnet registration", () => {
  it("registers alpen_testnet as a supported evm currency", () => {
    const evmLoader = coinModuleLoaders.find(loader => loader.family === "evm");

    expect(evmLoader?.supportedCoins).toContain("alpen_testnet");
  });

  it("is a supported currency once all coins are registered", () => {
    registerAllCoins();

    expect(isCurrencySupported(getCryptoCurrencyById("alpen_testnet"))).toBe(true);
  });

  it("resolves to the evm family", () => {
    registerAllCoins();

    expect(getCryptoCurrencyById("alpen_testnet").family).toBe("evm");
  });
});

describe("alpen registration", () => {
  it("registers alpen as a supported evm currency", () => {
    const evmLoader = coinModuleLoaders.find(loader => loader.family === "evm");

    expect(evmLoader?.supportedCoins).toContain("alpen");
  });

  it("is a supported currency once all coins are registered", () => {
    registerAllCoins();

    expect(isCurrencySupported(getCryptoCurrencyById("alpen"))).toBe(true);
  });

  it("resolves to the evm family", () => {
    registerAllCoins();

    expect(getCryptoCurrencyById("alpen").family).toBe("evm");
  });
});

describe("filecoin registration", () => {
  it("ships a local api that serves the account data", () => {
    registerAllCoins();
    const filecoin = getCryptoCurrencyById("filecoin");

    expect(hasLocalApi(filecoin)).toBe(true);
    expect(localApiServesAccountData(filecoin)).toBe(true);
  });
});

describe("polkadot registration", () => {
  it.each(["polkadot", "westend", "assethub_polkadot", "assethub_westend"])(
    "ships a local api for %s that the account data layer does not read",
    currencyId => {
      registerAllCoins();
      const currency = getCryptoCurrencyById(currencyId);

      expect(hasLocalApi(currency)).toBe(true);
      expect(localApiServesAccountData(currency)).toBe(false);
    },
  );
});

describe("cardano_testnet registration", () => {
  it("registers cardano_testnet as a supported cardano currency", () => {
    const cardanoLoader = coinModuleLoaders.find(loader => loader.family === "cardano");

    expect(cardanoLoader?.supportedCoins).toContain("cardano_testnet");
  });

  it("is a supported currency once all coins are registered", () => {
    registerAllCoins();

    expect(isCurrencySupported(getCryptoCurrencyById("cardano_testnet"))).toBe(true);
  });

  it("resolves to the cardano family", () => {
    registerAllCoins();

    expect(getCryptoCurrencyById("cardano_testnet").family).toBe("cardano");
  });
});
