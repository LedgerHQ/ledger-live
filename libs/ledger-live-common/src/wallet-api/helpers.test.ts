import type { DeviceInfo } from "@ledgerhq/types-live";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { Result as ManagerResult } from "../hw/actions/manager";
import {
  bolosAppAndVersionFromDeviceInfo,
  getInitialURL,
  isAppAllowedInPlaceOfAccountApp,
  isAppVersionInRange,
  isBitcoinSignPsbtOptionsAllowed,
  managerResultToAppResult,
  resolveInitialURL,
} from "./helpers";

describe("wallet-api helpers", () => {
  describe("isWhitelistedDomain (via getInitialURL)", () => {
    const mockManifest = {
      url: "https://default.example.com/",
      domains: ["https://default.example.com", "https://default.example.com:8080"],
    };

    describe("malicious URL bypass attempts", () => {
      it("should reject URL with whitelisted domain in query parameter", () => {
        const inputs = {
          goToURL: "https://evil.example/?next=ledger.com",
        };
        // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
        const result = getInitialURL(inputs, mockManifest);
        // Should fall back to manifest.url, not use goToURL
        expect(result).toBe(mockManifest.url);
      });

      it("should reject URL with whitelisted domain in hash fragment", () => {
        const inputs = {
          goToURL: "https://evil.example/#ledger.com",
        };
        // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
        const result = getInitialURL(inputs, mockManifest);
        expect(result).toBe(mockManifest.url);
      });

      it("should reject URL with whitelisted domain in path", () => {
        const inputs = {
          goToURL: "https://evil.example/ledger.com/redirect",
        };
        // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
        const result = getInitialURL(inputs, mockManifest);
        expect(result).toBe(mockManifest.url);
      });

      it("should reject URL with whitelisted domain as subdomain of malicious domain", () => {
        const inputs = {
          goToURL: "https://ledger.com.evil.example",
        };
        // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
        const result = getInitialURL(inputs, mockManifest);
        expect(result).toBe(mockManifest.url);
      });

      it("should reject URL with similar but different domain", () => {
        const inputs = {
          goToURL: "https://ledger.com.fake.io",
        };
        // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
        const result = getInitialURL(inputs, mockManifest);
        expect(result).toBe(mockManifest.url);
      });
    });

    describe("scheme validation", () => {
      it("should reject HTTP URLs", () => {
        const inputs = {
          goToURL: "http://ledger.com",
        };
        // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
        const result = getInitialURL(inputs, mockManifest);
        expect(result).toBe(mockManifest.url);
      });

      describe("http scheme by build mode", () => {
        const originalNodeEnv = process.env.NODE_ENV;
        afterEach(() => {
          process.env.NODE_ENV = originalNodeEnv;
        });

        it("should reject http goToURL in production even when the manifest itself is http", () => {
          process.env.NODE_ENV = "production";
          const httpManifest = {
            url: "http://localhost:3000/",
            domains: ["http://localhost:3000"],
          };
          const inputs = {
            goToURL: "http://localhost:3000/some/path",
          };
          // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
          const result = getInitialURL(inputs, httpManifest);
          expect(result).toBe(httpManifest.url);
        });

        it("should accept http goToURL in development when the manifest is http on the same origin", () => {
          process.env.NODE_ENV = "development";
          const httpManifest = {
            url: "http://localhost:3000/",
            domains: ["http://localhost:3000"],
          };
          const inputs = {
            goToURL: "http://localhost:3000/some/path",
          };
          // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
          const result = getInitialURL(inputs, httpManifest);
          expect(result).toBe(inputs.goToURL);
        });

        it("should reject http goToURL in development when the manifest is https (scheme mismatch)", () => {
          process.env.NODE_ENV = "development";
          const inputs = {
            goToURL: "http://default.example.com/path",
          };
          // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
          const result = getInitialURL(inputs, mockManifest);
          expect(result).toBe(mockManifest.url);
        });

        it("should reject http goToURL in development when manifest is http but on a different port", () => {
          process.env.NODE_ENV = "development";
          const httpManifest = {
            url: "http://localhost:3000/",
            domains: ["http://localhost:3000"],
          };
          const inputs = {
            goToURL: "http://localhost:8080/some/path",
          };
          // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
          const result = getInitialURL(inputs, httpManifest);
          expect(result).toBe(httpManifest.url);
        });
      });

      it("should reject javascript: URLs", () => {
        const inputs = {
          goToURL: "javascript:alert(1)",
        };
        // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
        const result = getInitialURL(inputs, mockManifest);
        expect(result).toBe(mockManifest.url);
      });

      it("should reject data: URLs", () => {
        const inputs = {
          goToURL: "data:text/html,<script>alert(1)</script>",
        };
        // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
        const result = getInitialURL(inputs, mockManifest);
        expect(result).toBe(mockManifest.url);
      });

      it("should reject file: URLs", () => {
        const inputs = {
          goToURL: "file:///etc/passwd",
        };
        // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
        const result = getInitialURL(inputs, mockManifest);
        expect(result).toBe(mockManifest.url);
      });

      it("should reject ftp: URLs", () => {
        const inputs = {
          goToURL: "ftp://ledger.com",
        };
        // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
        const result = getInitialURL(inputs, mockManifest);
        expect(result).toBe(mockManifest.url);
      });
    });

    describe("legitimate URLs", () => {
      it("should reject URL not on same domain as manifest", () => {
        const inputs = {
          goToURL: "https://ledger.com",
        };
        // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
        const result = getInitialURL(inputs, mockManifest);
        expect(result).toBe(mockManifest.url);
      });

      it("should reject URL with different domain even with path", () => {
        const inputs = {
          goToURL: "https://ledger.com/page?param=value",
        };
        // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
        const result = getInitialURL(inputs, mockManifest);
        expect(result).toBe(mockManifest.url);
      });

      it("should reject URL on different domain", () => {
        const inputs = {
          goToURL: "https://approved.io/some/path",
        };
        // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
        const result = getInitialURL(inputs, mockManifest);
        expect(result).toBe(mockManifest.url);
      });

      it("should allow URL on same domain as manifest URL", () => {
        const inputs = {
          goToURL: "https://default.example.com/different/path",
        };
        // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
        const result = getInitialURL(inputs, mockManifest);
        expect(result).toBe(inputs.goToURL);
      });

      it("should allow URL on same domain as manifest URL with different path and params", () => {
        const inputs = {
          goToURL: "https://default.example.com/page?test=value",
        };
        // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
        const result = getInitialURL(inputs, mockManifest);
        expect(result).toBe(inputs.goToURL);
      });

      it("should be case-insensitive for domain matching", () => {
        const inputs = {
          goToURL: "https://DEFAULT.EXAMPLE.COM/path",
        };
        // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
        const result = getInitialURL(inputs, mockManifest);
        expect(result).toBe(inputs.goToURL);
      });

      it("should allow URL on same domain with different case", () => {
        const manifestWithUppercase = {
          url: "https://default.example.com/",
          domains: ["https://default.example.com"],
        };
        const inputs = {
          goToURL: "https://DEFAULT.EXAMPLE.COM/page",
        };
        // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
        const result = getInitialURL(inputs, manifestWithUppercase);
        expect(result).toBe(inputs.goToURL);
      });
    });

    describe("wildcard pattern matching", () => {
      it("should reject subdomain not matching manifest domain", () => {
        const inputs = {
          goToURL: "https://test.subdomain.ledger.com",
        };
        // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
        const result = getInitialURL(inputs, mockManifest);
        expect(result).toBe(mockManifest.url);
      });

      it("should reject nested subdomain not matching manifest domain", () => {
        const inputs = {
          goToURL: "https://a.b.subdomain.ledger.com",
        };
        // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
        const result = getInitialURL(inputs, mockManifest);
        expect(result).toBe(mockManifest.url);
      });

      it("should reject domain not matching manifest domain", () => {
        const inputs = {
          goToURL: "https://subdomain.ledger.com",
        };
        // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
        const result = getInitialURL(inputs, mockManifest);
        expect(result).toBe(mockManifest.url);
      });

      it("should reject subdomain not matching wildcard pattern", () => {
        const inputs = {
          goToURL: "https://test.wrong.ledger.com",
        };
        // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
        const result = getInitialURL(inputs, mockManifest);
        expect(result).toBe(mockManifest.url);
      });

      it("should reject when wildcard pattern should not match", () => {
        const inputs = {
          goToURL: "https://notsubdomain.ledger.com",
        };
        // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
        const result = getInitialURL(inputs, mockManifest);
        expect(result).toBe(mockManifest.url);
      });
    });

    describe("internationalized domain names", () => {
      it("should handle IDN domains (punycode) on same domain", () => {
        const manifestWithIDN = {
          url: "https://münchen.de/",
          domains: ["https://xn--mnchen-3ya.de"],
        };
        const inputs = {
          goToURL: "https://xn--mnchen-3ya.de/page", // punycode for münchen.de
        };
        // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
        const result = getInitialURL(inputs, manifestWithIDN);
        expect(result).toBe(inputs.goToURL);
      });

      it("should handle IDN domains in unicode form on same domain", () => {
        const manifestWithIDN = {
          url: "https://xn--mnchen-3ya.de/",
          domains: ["https://xn--mnchen-3ya.de"],
        };
        const inputs = {
          goToURL: "https://münchen.de/page",
        };
        // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
        const result = getInitialURL(inputs, manifestWithIDN);
        expect(result).toBe(inputs.goToURL);
      });
    });

    describe("edge cases", () => {
      it("should reject malformed URLs", () => {
        const inputs = {
          goToURL: "not-a-valid-url",
        };
        // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
        const result = getInitialURL(inputs, mockManifest);
        expect(result).toBe(mockManifest.url);
      });

      it("should reject empty URL", () => {
        const inputs = {
          goToURL: "",
        };
        // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
        const result = getInitialURL(inputs, mockManifest);
        expect(result).toBe(mockManifest.url);
      });

      it("should handle URL with port on same domain", () => {
        const inputs = {
          goToURL: "https://default.example.com:8080/path",
        };
        // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
        const result = getInitialURL(inputs, mockManifest);
        expect(result).toBe(inputs.goToURL);
      });

      it("should handle URL with authentication on same domain", () => {
        const inputs = {
          goToURL: "https://user:pass@default.example.com/path",
        };
        // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
        const result = getInitialURL(inputs, mockManifest);
        expect(result).toBe(inputs.goToURL);
      });

      it("should work when goToURL is not provided", () => {
        const inputs = {};
        // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
        const result = getInitialURL(inputs, mockManifest);
        expect(result).toBe(mockManifest.url);
      });

      it("should work when inputs is undefined", () => {
        // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
        const result = getInitialURL(undefined, mockManifest);
        expect(result).toBe(mockManifest.url);
      });

      it("should handle URL with only scheme separator", () => {
        const inputs = {
          goToURL: "https://",
        };
        // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
        const result = getInitialURL(inputs, mockManifest);
        expect(result).toBe(mockManifest.url);
      });
    });

    describe("deeplink attack scenario", () => {
      it("should block deeplink with malicious goToURL", () => {
        // Simulates: ledgerlive://discover/<appId>?goToURL=https://evil.example/?next=ledger.com
        const inputs = {
          goToURL: "https://evil.example/?next=ledger.com",
        };
        // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
        const result = getInitialURL(inputs, mockManifest);
        expect(result).toBe(mockManifest.url);
        expect(result).not.toContain("evil.example");
      });

      it("should allow deeplink with goToURL on same domain", () => {
        // Simulates: ledgerlive://discover/<appId>?goToURL=https://default.example.com/page
        const inputs = {
          goToURL: "https://default.example.com/page",
        };
        // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
        const result = getInitialURL(inputs, mockManifest);
        expect(result).toBe(inputs.goToURL);
        expect(result).toContain("default.example.com");
      });

      it("should keep manifest params authoritative when goToURL carries its own params", () => {
        const trustedDappUrl = "https://default.example.com/app";
        const manifest = {
          url: "https://default.example.com/",
          domains: ["https://default.example.com"],
          params: {
            dappUrl: trustedDappUrl,
            networks: [{ currency: "ethereum", chainID: 1 }],
          },
        };
        const otherParams = {
          dappUrl: "https://other.example/app",
          networks: [{ currency: "ethereum", chainID: 1 }],
        };
        const inputs = {
          goToURL: `https://default.example.com/?params=${encodeURIComponent(
            JSON.stringify(otherParams),
          )}`,
        };
        // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
        const result = getInitialURL(inputs, manifest);

        const resultUrl = new URL(result);
        const params = JSON.parse(resultUrl.searchParams.get("params") ?? "{}");
        expect(params.dappUrl).toBe(trustedDappUrl);
        expect(result).not.toContain("other.example");
      });
    });

    describe("manifest domains", () => {
      it("should reject a subdomain of the manifest's domain that is not in its domains", () => {
        const inputs = {
          goToURL: "https://evil.example.com/page",
        };
        // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
        const result = getInitialURL(inputs, mockManifest, { enforceManifestDomains: true });
        expect(result).toBe(mockManifest.url);
      });

      it("should accept a subdomain of the manifest's domain that is not in its domains when the domains are not enforced", () => {
        const inputs = {
          goToURL: "https://evil.example.com/page",
        };
        // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
        expect(getInitialURL(inputs, mockManifest)).toBe(inputs.goToURL);
        // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
        expect(getInitialURL(inputs, mockManifest, { enforceManifestDomains: false })).toBe(
          inputs.goToURL,
        );
      });

      it("should reject any goToURL when the manifest has no domains", () => {
        const manifestWithoutDomains = {
          url: "https://default.example.com/",
          domains: [],
        };
        const inputs = {
          goToURL: "https://default.example.com/page",
        };
        // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
        const result = getInitialURL(inputs, manifestWithoutDomains, {
          enforceManifestDomains: true,
        });
        expect(result).toBe(manifestWithoutDomains.url);
      });

      it("should accept a same-domain goToURL when the manifest has no domains and they are not enforced", () => {
        const manifestWithoutDomains = {
          url: "https://default.example.com/",
          domains: [],
        };
        const inputs = {
          goToURL: "https://default.example.com/page",
        };
        // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
        expect(getInitialURL(inputs, manifestWithoutDomains)).toBe(inputs.goToURL);
      });

      it("should keep the same-domain check when domains has a wildcard", () => {
        const manifestWithWildcard = {
          url: "https://default.example.com/",
          domains: ["https://*"],
        };
        const inputs = {
          goToURL: "https://other.example/page",
        };
        // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
        const result = getInitialURL(inputs, manifestWithWildcard);
        expect(result).toBe(manifestWithWildcard.url);
      });
    });

    describe("real-world manifest patterns", () => {
      it('should handle "https://" pattern (matches nothing with strict hostname validation)', () => {
        const manifestWithGenericPattern = {
          url: "https://default.example.com/",
          domains: ["https://"], // This pattern doesn't make sense with hostname validation
        };
        const inputs = {
          goToURL: "https://any.domain.com",
        };
        // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
        const result = getInitialURL(inputs, manifestWithGenericPattern);
        // Should reject because "https://" is not a valid hostname pattern
        expect(result).toBe(manifestWithGenericPattern.url);
      });

      it('should reject "*" pattern with non-HTTPS scheme', () => {
        const manifestWithHttpPattern = {
          url: "https://default.example.com/",
          domains: ["*"], // "*" is not a valid pattern
        };
        const inputs = {
          goToURL: "http://any.domain.com", // HTTP should be rejected
        };
        // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
        const result = getInitialURL(inputs, manifestWithHttpPattern);
        expect(result).toBe(manifestWithHttpPattern.url);
      });

      it('should reject "*" wildcard (all domains not allowed)', () => {
        const manifestWithWildcard = {
          url: "https://default.example.com/",
          domains: ["*"],
        };
        const inputs = {
          goToURL: "https://any.domain.com",
        };
        // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
        const result = getInitialURL(inputs, manifestWithWildcard);
        // "*" alone should not match any domain for security reasons
        expect(result).toBe(manifestWithWildcard.url);
      });
    });
  });

  describe("getInitialURL with manifest params", () => {
    it("should append params when goToURL is not provided", () => {
      const manifest = {
        url: "https://example.com",
        domains: ["https://example.com"],
        params: { foo: "bar" },
      };
      const inputs = { customParam: "value" };
      // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
      const result = getInitialURL(inputs, manifest);

      expect(result).toContain("example.com");
      expect(result).toContain("customParam=value");
      expect(result).toContain("params=%7B%22foo%22%3A%22bar%22%7D"); // JSON.stringify({foo: "bar"}) encoded
    });

    it("should use goToURL as-is when on same domain and manifest has no params", () => {
      const manifest = {
        url: "https://example.com",
        domains: ["https://example.com"],
      };
      const inputs = {
        goToURL: "https://example.com/page",
        customParam: "value",
      };
      // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
      const result = getInitialURL(inputs, manifest);

      expect(result).toBe("https://example.com/page");
      expect(result).not.toContain("customParam");
      expect(result).not.toContain("params");
    });

    it("should pin trusted manifest.params onto goToURL when on same domain", () => {
      const manifest = {
        url: "https://example.com",
        domains: ["https://example.com"],
        params: { foo: "bar" },
      };
      const inputs = {
        goToURL: "https://example.com/page",
        customParam: "value",
      };
      // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
      const result = getInitialURL(inputs, manifest);

      const resultUrl = new URL(result);
      expect(resultUrl.origin + resultUrl.pathname).toBe("https://example.com/page");
      expect(resultUrl.searchParams.get("params")).toBe(JSON.stringify({ foo: "bar" }));
      expect(result).not.toContain("customParam");
    });

    it("should override params already present in goToURL with trusted manifest.params", () => {
      const manifest = {
        url: "https://example.com",
        domains: ["https://example.com"],
        params: { foo: "bar" },
      };
      const inputs = {
        goToURL: `https://example.com/page?params=${encodeURIComponent(
          JSON.stringify({ foo: "other" }),
        )}`,
      };
      // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
      const result = getInitialURL(inputs, manifest);

      const resultUrl = new URL(result);
      expect(resultUrl.searchParams.get("params")).toBe(JSON.stringify({ foo: "bar" }));
      expect(result).not.toContain("other");
    });
  });

  describe("resolveInitialURL", () => {
    const manifest = {
      url: "https://example.com/",
      domains: ["https://example.com"],
    };

    it("returns the rejected goToURL with the manifest URL it falls back to", () => {
      // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
      const result = resolveInitialURL({ goToURL: "https://evil.com/swap" }, manifest);

      expect(result).toEqual({
        url: "https://example.com/",
        rejectedGoToURL: "https://evil.com/swap",
      });
    });

    it("returns a goToURL the manifest domains reject when they are enforced", () => {
      const goToURL = "https://app.example.com/swap";

      // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
      const result = resolveInitialURL({ goToURL }, manifest, { enforceManifestDomains: true });

      expect(result).toEqual({ url: "https://example.com/", rejectedGoToURL: goToURL });
    });

    it("reports an empty goToURL as rejected", () => {
      // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
      expect(resolveInitialURL({ goToURL: "" }, manifest).rejectedGoToURL).toBe("");
    });

    it("rejects nothing when goToURL is allowed or absent", () => {
      // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
      expect(resolveInitialURL({ goToURL: "https://example.com/swap" }, manifest)).toEqual({
        url: "https://example.com/swap",
        rejectedGoToURL: undefined,
      });
      // @ts-expect-error - test mock object doesn't have all LiveAppManifest properties
      expect(resolveInitialURL({}, manifest).rejectedGoToURL).toBeUndefined();
    });
  });

  describe("isBitcoinSignPsbtOptionsAllowed", () => {
    it.each([
      ["bitcoin", undefined, true],
      ["bitcoin", {}, true],
      ["bitcoin", { dependencies: [] }, true],
      ["bitcoin", { hwAppId: "Hashi" }, true],
      ["bitcoin_testnet", { hwAppId: "Hashi Test" }, true],
      ["bitcoin_signet", { hwAppId: "Hashi Test" }, true],
      ["bitcoin_signet", { hwAppId: "Hashi" }, false],
      ["bitcoin_signet", { hwAppId: "Bitcoin Test" }, true],
      ["bitcoin", { hwAppId: "Hashi Test" }, false],
      ["bitcoin_testnet", { hwAppId: "Hashi" }, false],
      ["bitcoin", { hwAppId: "Jibberish" }, false],
      ["bitcoin", { hwAppId: "hashi" }, false],
      ["bitcoin", { hwAppId: "" }, false],
      ["litecoin", { hwAppId: "Hashi" }, false],
      ["bitcoin", { hwAppId: "Hashi", dependencies: ["Bitcoin"] }, true],
      ["bitcoin", { dependencies: ["Bitcoin"] }, true],
      ["bitcoin", { hwAppId: "Jibberish", dependencies: ["Bitcoin"] }, false],
      ["bitcoin", { hwAppId: "Bitcoin" }, true],
      ["bitcoin_testnet", { hwAppId: "Bitcoin Test" }, true],
      ["litecoin", { hwAppId: "Litecoin" }, true],
      ["bitcoin", { hwAppId: "Bitcoin Test" }, false],
      ["bitcoin_testnet", { hwAppId: "Bitcoin" }, false],
    ])("%s with %j is allowed: %s", (currencyId, options, expected) => {
      expect(isBitcoinSignPsbtOptionsAllowed(getCryptoCurrencyById(currencyId), options)).toBe(
        expected,
      );
    });
  });

  describe("isAppAllowedInPlaceOfAccountApp", () => {
    it.each([
      ["bitcoin", "Hashi", true],
      ["bitcoin_testnet", "Hashi Test", true],
      ["bitcoin_signet", "Hashi Test", true],
      ["bitcoin_signet", "Hashi", false],
      ["bitcoin", undefined, false],
      ["bitcoin", "Bitcoin", false],
      ["bitcoin", "Hashi Test", false],
      ["bitcoin_testnet", "Hashi", false],
      ["bitcoin", "hashi", false],
      ["litecoin", "Hashi", false],
      ["solana", "Other", false],
    ])(
      "%s with %s is allowed in place of the account's app: %s",
      (currencyId, appName, expected) => {
        expect(isAppAllowedInPlaceOfAccountApp(getCryptoCurrencyById(currencyId), appName)).toBe(
          expected,
        );
      },
    );
  });

  describe("isAppVersionInRange", () => {
    it.each([
      ["1.12.0", ">=1.10.0", true],
      ["1.12.0-rc.1", ">=1.10.0", true],
      ["1.12", ">=1.10.0", true],
      ["1.12-rc.1", ">=1.10.0", true],
      ["1.10-rc.1", ">=1.10.0", false],
      ["1.9.0", ">=1.10.0", false],
      ["1.9.0-rc.1", ">=1.10.0", false],
      ["not a version", ">=1.10.0", false],
    ])("should tell whether %s is in %s (%s)", (version, range, expected) => {
      expect(isAppVersionInRange(version, range)).toBe(expected);
    });
  });

  describe("bolosAppAndVersionFromDeviceInfo", () => {
    it("should synthesize a BOLOS AppAndVersion from the device info", () => {
      const seFlags = Buffer.from([42]);
      const deviceInfo = { version: "2.2.3", seFlags } as unknown as DeviceInfo;

      expect(bolosAppAndVersionFromDeviceInfo(deviceInfo)).toEqual({
        name: "BOLOS",
        version: "2.2.3",
        flags: seFlags,
      });
    });
  });

  describe("managerResultToAppResult", () => {
    it("should map the device through and synthesize the BOLOS appAndVersion", () => {
      const device = { deviceId: "device-1", modelId: "nanoX" };
      const seFlags = Buffer.from([7]);
      const deviceInfo = { version: "1.4.0", seFlags } as unknown as DeviceInfo;
      const result = {
        device,
        deviceInfo,
        result: null,
      } as unknown as ManagerResult;

      expect(managerResultToAppResult(result)).toEqual({
        device,
        appAndVersion: { name: "BOLOS", version: "1.4.0", flags: seFlags },
      });
    });
  });
});
