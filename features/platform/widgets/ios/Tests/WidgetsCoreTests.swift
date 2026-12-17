import Foundation
import XCTest

@testable import WidgetsCore

final class WidgetsCoreTests: XCTestCase {
  func testUsesSupportedPageSizesAndMarketCapOrder() throws {
    for (count, pageSize) in [(1, "1"), (3, "5"), (6, "20")] {
      let url = try MarketClient.assetsURL(currency: "eur", count: count)
      XCTAssertEqual(url.path, "/v3/markets")
      XCTAssertEqual(
        query(url),
        [
          "page": "0", "pageSize": pageSize, "sort": "market-cap-rank", "supported": "true",
          "to": "eur",
        ])
    }
  }

  func testSelectedAssetAndSearchUseSeparateFilters() throws {
    let selected = try MarketClient.assetsURL(currency: "gbp", count: 1, id: "usd-coin")
    let search = try MarketClient.assetsURL(currency: "usd", count: 20, search: "USD & gold")
    XCTAssertEqual(query(selected)["ids"], "usd-coin")
    XCTAssertEqual(query(search)["filter"], "USD & gold")
  }

  func testChartRequestsOneDayEvenForAnIDContainingSlashes() throws {
    let url = try MarketClient.chartURL(assetID: "ethereum/erc20/usdc", currency: "jpy")
    XCTAssertEqual(
      URLComponents(url: url, resolvingAgainstBaseURL: false)?.percentEncodedPath,
      "/v3/markets/chart/1d/ethereum%2Ferc20%2Fusdc")
    XCTAssertEqual(query(url), ["to": "jpy"])
  }

  func testCurrencySelectionMatchesCVSAllowlistAndCryptoFallback() {
    XCTAssertEqual(
      MarketQuoteCurrency.resolve(ticker: "eur", isCrypto: false, supported: ["EUR"]), "eur")
    XCTAssertEqual(
      MarketQuoteCurrency.resolve(ticker: "amd", isCrypto: false, supported: ["EUR"]), "usd")
    XCTAssertEqual(
      MarketQuoteCurrency.resolve(ticker: "gbp", isCrypto: false, supported: nil), "gbp")
    XCTAssertEqual(
      MarketQuoteCurrency.resolve(ticker: "btc", isCrypto: true, supported: ["BTC"]), "usd")
  }

  func testPricesAndChartPointsAreConvertedWithoutChangingThe24HourPercentage() async throws {
    let client = makeClient { request in
      let url = try XCTUnwrap(request.url)
      switch url.path {
      case "/v3/supported/markets/chart/to": return (200, "[\"USD\",\"EUR\"]")
      case "/v3/spot/simple":
        XCTAssertEqual(self.query(url), ["froms": "usd", "to": "amd"])
        return (200, #"{"USD":400}"#)
      case "/v3/markets":
        XCTAssertEqual(self.query(url)["to"], "usd")
        return (
          200,
          #"[{"id":"bitcoin","ledgerIds":["bitcoin"],"name":"Bitcoin","ticker":"btc","price":5,"priceChangePercentage24h":1.7}]"#
        )
      case "/v3/markets/chart/1d/bitcoin":
        XCTAssertEqual(self.query(url)["to"], "usd")
        return (200, #"{"values":[[2000,5],[1000,4]]}"#)
      default: throw URLError(.unsupportedURL)
      }
    }
    let result = try await MarketRepository(client: client, defaults: nil)
      .snapshot(settings: settings("AMD"), count: 3)
    let quote = try XCTUnwrap(result.snapshot.quotes.first)
    XCTAssertEqual(quote.price, 2_000)
    XCTAssertEqual(quote.asset.priceChangePercentage24h, 1.7)
    XCTAssertEqual(
      quote.points, [.init(timestamp: 1000, price: 1600), .init(timestamp: 2000, price: 2000)])
  }

  func testRankingsPreserveServerOrderAndKeepRowsWithoutCharts() async throws {
    let assets = (1...8).map { n in
      #"{"id":"asset\#(n)","name":"Asset \#(n)","ticker":"a\#(n)","price":\#(n)}"#
    }
    let client = makeClient { request in
      if request.url?.path == "/v3/markets" {
        return (200, "[\(([assets[0]] + assets).joined(separator: ","))]")
      }
      return (503, "{}")
    }
    let repository = MarketRepository(client: client, defaults: nil)
    for count in [3, 6] {
      let result = try await repository.snapshot(settings: settings("USD"), count: count)
      XCTAssertEqual(result.snapshot.quotes.map(\.id), (1...count).map { "asset\($0)" })
      XCTAssertTrue(result.snapshot.quotes.allSatisfy { $0.points.isEmpty })
    }
  }

  func testCachedResultNeverCrossesCurrenciesOrExpiresIntoFreshData() async throws {
    let suite = "market-widget-tests.\(UUID())"
    let defaults = try XCTUnwrap(UserDefaults(suiteName: suite))
    defer { defaults.removePersistentDomain(forName: suite) }
    let start = Date(timeIntervalSince1970: 1_000)
    let live = makeClient { _ in
      (200, #"[{"id":"bitcoin","name":"Bitcoin","ticker":"btc","price":17}]"#)
    }
    let result = try await MarketRepository(client: live, defaults: defaults, now: { start })
      .snapshot(settings: settings("USD"), count: 1, id: "bitcoin")
    XCTAssertFalse(result.isCached)

    let failing = makeClient { _ in (503, "{}") }
    let offline = MarketRepository(client: failing, defaults: defaults, now: { start + 60 })
    let cached = try await offline.snapshot(settings: settings("USD"), count: 1, id: "bitcoin")
    XCTAssertEqual(cached.snapshot.quotes.first?.price, 17)
    XCTAssertTrue(cached.isCached)
    await assertUnavailable(offline, ticker: "EUR", id: "bitcoin")
    await assertUnavailable(offline, ticker: "USD", id: "solana")
    let blocked = makeClient { _ in (451, "{}") }
    await assertUnavailable(
      .init(client: blocked, defaults: defaults, now: { start + 60 }), ticker: "USD",
      id: "bitcoin")
    let expired = makeClient { _ in (503, "{}") }
    await assertUnavailable(
      .init(client: expired, defaults: defaults, now: { start + 3601 }), ticker: "USD",
      id: "bitcoin")
  }

  func testPreferencesPersistOnlyWhenTheyChange() throws {
    let suite = "market-widget-tests.\(UUID())"
    let defaults = try XCTUnwrap(UserDefaults(suiteName: suite))
    defer { defaults.removePersistentDomain(forName: suite) }
    XCTAssertNil(MarketWidgetSettings.load(from: defaults))
    XCTAssertTrue(settings("USD").save(to: defaults))
    XCTAssertFalse(settings("USD").save(to: defaults))
    XCTAssertTrue(settings("EUR").save(to: defaults))
    XCTAssertEqual(MarketWidgetSettings.load(from: defaults), settings("EUR"))
  }

  func testIconURLUsesTheFirstLedgerIDKnownToTheCDNIndex() throws {
    let index: MarketIconIndex = try JSONDecoder().decode(
      MarketIconIndex.self,
      from: Data(
        #"{"ethereum/erc20/usd_tether__erc20_":{"icon":"USDT.png"},"base":{"icon":"ETH.png"}}"#.utf8
      ))
    let url = MarketClient.iconURL(
      ledgerIds: ["unknown", "ethereum/erc20/usd_tether__erc20_", "base"], index: index)
    XCTAssertEqual(url?.absoluteString, "https://crypto-icons.ledger.com/USDT.png")
    XCTAssertNil(MarketClient.iconURL(ledgerIds: ["tron/trc20/staked_trx"], index: index))
    XCTAssertNil(MarketClient.iconURL(ledgerIds: nil, index: index))
  }

  func testIconURLRejectsFileNamesThatCouldLeaveTheCDNRoot() throws {
    for file in ["../secret.png", "a/b.png", ".hidden.png", "icon.svg", "https://evil.test/a.png"] {
      let index: MarketIconIndex = try JSONDecoder().decode(
        MarketIconIndex.self, from: Data(#"{"bitcoin":{"icon":"\#(file)"}}"#.utf8))
      XCTAssertNil(MarketClient.iconURL(ledgerIds: ["bitcoin"], index: index), file)
    }
  }

  func testIconsComeFromTheCDNAndTheIndexIsOnlyFetchedWhenAnIconIsMissing() async throws {
    let requests = RequestLog()
    let client = makeClient { request in
      let url = try XCTUnwrap(request.url)
      requests.append(url)
      switch (url.host, url.path) {
      case ("crypto-icons.ledger.com", "/index.json"):
        return (200, #"{"bitcoin":{"icon":"BTC.png"}}"#)
      case ("crypto-icons.ledger.com", _): return (404, "")
      default:
        return (
          200,
          #"[{"id":"bitcoin","ledgerIds":["bitcoin"],"name":"Bitcoin","ticker":"btc","price":1}]"#
        )
      }
    }
    _ = try await MarketRepository(client: client, defaults: nil)
      .snapshot(settings: settings("USD"), count: 1, id: "bitcoin")
    XCTAssertEqual(
      requests.urls.filter { $0.host == "crypto-icons.ledger.com" }.map(\.path),
      ["/index.json", "/BTC.png"])
    XCTAssertFalse(requests.urls.contains { $0.host?.contains("proxycgassets") == true })
  }

  func testIconsCachedWithoutACDNSourceAreReplacedAndCDNIconsAreReused() async throws {
    let suite = "market-widget-tests.\(UUID())"
    let defaults = try XCTUnwrap(UserDefaults(suiteName: suite))
    defer { defaults.removePersistentDomain(forName: suite) }
    let start = Date(timeIntervalSince1970: 1_000)
    let legacyIcon = Data([1, 2, 3])
    let bitcoin = MarketAsset(
      id: "bitcoin", ledgerIds: ["bitcoin"], name: "Bitcoin", ticker: "btc", price: 1,
      priceChangePercentage24h: 1, updatedAt: nil)
    let legacy = MarketSnapshot(
      date: start,
      quotes: [
        MarketQuote(asset: bitcoin, price: 1, points: [], icon: legacyIcon, iconSource: nil)
      ])
    defaults.set(
      try JSONEncoder().encode(["1.bitcoin": legacy]), forKey: "marketSnapshot.USD.false")
    XCTAssertNil(legacy.quotes[0].cdnIcon)

    let requests = RequestLog()
    let client = makeClient { request in
      let url = try XCTUnwrap(request.url)
      requests.append(url)
      switch (url.host, url.path) {
      case ("crypto-icons.ledger.com", "/index.json"):
        return (200, #"{"bitcoin":{"icon":"BTC.png"}}"#)
      case ("crypto-icons.ledger.com", "/BTC.png"): return (200, Self.pngBase64)
      default:
        return (
          200,
          #"[{"id":"bitcoin","ledgerIds":["bitcoin"],"name":"Bitcoin","ticker":"btc","price":1}]"#
        )
      }
    }
    let first = try await MarketRepository(client: client, defaults: defaults, now: { start + 60 })
      .snapshot(settings: settings("USD"), count: 1, id: "bitcoin")
    let quote = try XCTUnwrap(first.snapshot.quotes.first)
    XCTAssertEqual(quote.iconSource?.absoluteString, "https://crypto-icons.ledger.com/BTC.png")
    XCTAssertNotNil(quote.cdnIcon)
    XCTAssertNotEqual(quote.icon, legacyIcon)

    let cdnRequests = requests.urls.filter { $0.host == "crypto-icons.ledger.com" }.count
    let second = try await MarketRepository(
      client: client, defaults: defaults, now: { start + 120 }
    ).snapshot(settings: settings("USD"), count: 1, id: "bitcoin")
    XCTAssertEqual(second.snapshot.quotes.first?.icon, quote.icon)
    XCTAssertEqual(requests.urls.filter { $0.host == "crypto-icons.ledger.com" }.count, cdnRequests)
  }

  private static let pngBase64 =
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="

  func testAssetLinksCarryTheWidgetSourceSoTheAppTracksTheTapAndKeepsItsLock() throws {
    let asset = MarketAsset(
      id: "tether", ledgerIds: ["ethereum/erc20/usd_tether__erc20_"], name: "Tether",
      ticker: "usdt", price: 1, priceChangePercentage24h: 0, updatedAt: nil)
    let url = try XCTUnwrap(asset.destination(size: "xlarge"))
    let components = try XCTUnwrap(URLComponents(url: url, resolvingAgainstBaseURL: false))
    XCTAssertEqual(components.scheme, "ledgerwallet")
    XCTAssertEqual(components.host, "market")
    XCTAssertEqual(components.path, "/ethereum/erc20/usd_tether__erc20_")
    XCTAssertEqual(query(url)["ajs_prop_source"], "widget")
    XCTAssertEqual(query(url)["ajs_prop_campaign"], "market")
    let trackData = try XCTUnwrap(query(url)["ajs_prop_track_data"])
    XCTAssertEqual(
      try JSONDecoder().decode([String: String].self, from: Data(trackData.utf8)),
      ["widget": "market", "size": "xlarge", "asset": "tether"])
  }

  func testLinksWithoutAnAssetStillIdentifyTheWidgetAndSize() throws {
    let url = try XCTUnwrap(MarketWidgetLink.url(size: "small"))
    XCTAssertEqual(url.host, "market")
    XCTAssertEqual(query(url)["ajs_prop_source"], "widget")
    let trackData = try XCTUnwrap(query(url)["ajs_prop_track_data"])
    XCTAssertEqual(
      try JSONDecoder().decode([String: String].self, from: Data(trackData.utf8)),
      ["widget": "market", "size": "small"])
  }

  func testWidgetSizesFollowTheProductNamesAcrossIPhoneAndIPad() {
    XCTAssertEqual(MarketWidgetSize.name(forFamily: "systemSmall"), "small")
    XCTAssertEqual(MarketWidgetSize.name(forFamily: "systemMedium"), "large")
    XCTAssertEqual(MarketWidgetSize.name(forFamily: "systemLarge"), "xlarge")
    XCTAssertEqual(MarketWidgetSize.name(forFamily: "systemExtraLarge"), "xlarge")
    XCTAssertNil(MarketWidgetSize.name(forFamily: "accessoryCircular"))
  }

  func testOnlyMarketWidgetsAreReportedAsInstalled() {
    XCTAssertEqual(
      InstalledMarketWidget(kind: "MarketAssetWidget", family: "systemSmall"),
      InstalledMarketWidget(widget: "market", size: "small"))
    XCTAssertEqual(
      InstalledMarketWidget(kind: "MarketRankingsWidget", family: "systemMedium"),
      InstalledMarketWidget(widget: "market", size: "large"))
    XCTAssertNil(InstalledMarketWidget(kind: "SomeOtherWidget", family: "systemSmall"))
    XCTAssertNil(InstalledMarketWidget(kind: "MarketAssetWidget", family: "accessoryCircular"))
  }

  func testInstallChangesReportEveryAddedAndRemovedWidgetIncludingDuplicates() {
    let small = InstalledMarketWidget(widget: "market", size: "small")
    let large = InstalledMarketWidget(widget: "market", size: "large")
    let xlarge = InstalledMarketWidget(widget: "market", size: "xlarge")

    XCTAssertEqual(
      MarketWidgetInstalls.changes(previous: nil, current: [small, large]),
      InstalledMarketWidgetChanges(added: [large, small], removed: []))
    XCTAssertEqual(
      MarketWidgetInstalls.changes(previous: [small, large], current: [small, large]),
      InstalledMarketWidgetChanges(added: [], removed: []))
    XCTAssertEqual(
      MarketWidgetInstalls.changes(previous: [small, large], current: [large, xlarge, xlarge]),
      InstalledMarketWidgetChanges(added: [xlarge, xlarge], removed: [small]))
    XCTAssertEqual(
      MarketWidgetInstalls.changes(previous: [small, small], current: [small]),
      InstalledMarketWidgetChanges(added: [], removed: [small]))
  }

  func testEachInstallIsReportedOnceAcrossSyncs() throws {
    let suite = "market-widget-tests.\(UUID())"
    let defaults = try XCTUnwrap(UserDefaults(suiteName: suite))
    defer { defaults.removePersistentDomain(forName: suite) }
    let small = InstalledMarketWidget(widget: "market", size: "small")

    XCTAssertEqual(
      MarketWidgetInstalls.sync(current: [small], defaults: defaults).added, [small])
    XCTAssertEqual(
      MarketWidgetInstalls.sync(current: [small], defaults: defaults),
      InstalledMarketWidgetChanges(added: [], removed: []))
    XCTAssertEqual(
      MarketWidgetInstalls.sync(current: [], defaults: defaults).removed, [small])
    XCTAssertEqual(
      MarketWidgetInstalls.sync(current: [], defaults: defaults),
      InstalledMarketWidgetChanges(added: [], removed: []))
  }

  func testPreviouslySavedAppearanceDoesNotAffectWidgetSettings() throws {
    let data = Data(
      #"{"enabled":true,"ticker":"EUR","isCrypto":false,"fractionDigits":2,"locale":"en-US","theme":"dark"}"#
        .utf8)
    XCTAssertEqual(try JSONDecoder().decode(MarketWidgetSettings.self, from: data), settings("EUR"))
  }

  func testBalanceSnapshotIsSavedOnlyWhenItChanges() throws {
    let suite = "market-widget-tests.\(UUID())"
    let defaults = try XCTUnwrap(UserDefaults(suiteName: suite))
    defer { defaults.removePersistentDomain(forName: suite) }
    let decoded = try JSONDecoder().decode(
      BalanceWidgetSnapshot.self,
      from: Data(
        #"{"enabled":true,"balance":1258.93,"changeRatio":0.0087,"points":[1,2],"ticker":"USD","isCrypto":false,"fractionDigits":2,"locale":"en-US","discreet":false,"updatedAt":1700000000000}"#
          .utf8))
    XCTAssertEqual(decoded, balance())
    XCTAssertEqual(decoded.updatedDate, Date(timeIntervalSince1970: 1_700_000_000))
    XCTAssertTrue(decoded.save(to: defaults))
    XCTAssertFalse(decoded.save(to: defaults))
    XCTAssertEqual(BalanceWidgetSnapshot.load(from: defaults), decoded)
  }

  func testWidgetEyeOverridesHideBalanceUntilTheAppSettingChanges() throws {
    let suite = "market-widget-tests.\(UUID())"
    let defaults = try XCTUnwrap(UserDefaults(suiteName: suite))
    defer { defaults.removePersistentDomain(forName: suite) }
    let visible = balance()
    visible.save(to: defaults)
    XCTAssertFalse(BalanceWidgetVisibility.isHidden(visible, defaults: defaults))

    BalanceWidgetVisibility.toggle(defaults: defaults)
    XCTAssertTrue(BalanceWidgetVisibility.isHidden(visible, defaults: defaults))
    balance(1_300).save(to: defaults)
    XCTAssertTrue(BalanceWidgetVisibility.isHidden(balance(1_300), defaults: defaults))

    let discreet = balance(discreet: true)
    discreet.save(to: defaults)
    XCTAssertTrue(BalanceWidgetVisibility.isHidden(discreet, defaults: defaults))
    BalanceWidgetVisibility.toggle(defaults: defaults)
    XCTAssertFalse(BalanceWidgetVisibility.isHidden(discreet, defaults: defaults))
    visible.save(to: defaults)
    XCTAssertFalse(BalanceWidgetVisibility.isHidden(visible, defaults: defaults))
  }

  func testHiddenBalanceKeepsTheCurrencySymbol() {
    XCTAssertEqual(balance().formatter.masked, "$ ••••")
    XCTAssertEqual(balance().formatter.string(1_258.93), "$1,258.93")
    let btc = WidgetAmountFormatter(
      ticker: "BTC", isCrypto: true, fractionDigits: 8, locale: "en-US")
    XCTAssertEqual(btc.masked, "•••• BTC")
  }

  func testBalanceLinksOpenThePortfolioWithTheWidgetSourceAndAction() throws {
    let url = try XCTUnwrap(BalanceWidgetLink.url(size: "large", action: .refresh))
    XCTAssertEqual(url.scheme, "ledgerwallet")
    XCTAssertEqual(url.host, "portfolio")
    XCTAssertEqual(query(url)["ajs_prop_source"], "widget")
    XCTAssertEqual(query(url)["ajs_prop_campaign"], "balance")
    let trackData = try XCTUnwrap(query(url)["ajs_prop_track_data"])
    XCTAssertEqual(
      try JSONDecoder().decode([String: String].self, from: Data(trackData.utf8)),
      ["widget": "balance", "size": "large", "action": "refresh"])
    XCTAssertEqual(
      InstalledMarketWidget(kind: "BalanceWidget", family: "systemMedium"),
      InstalledMarketWidget(widget: "balance", size: "large"))
  }

  func testCryptoCountervalueConvertsWithTheCurrencyIdNotTheTicker() async throws {
    let client = makeClient { request in
      let url = try XCTUnwrap(request.url)
      switch url.path {
      case "/v3/spot/simple":
        XCTAssertEqual(self.query(url), ["froms": "usd", "to": "bitcoin"])
        return (200, #"{"USD":0.00002}"#)
      default: throw URLError(.unsupportedURL)
      }
    }
    let settings = MarketWidgetSettings(
      enabled: true, ticker: "BTC", isCrypto: true, fractionDigits: 8, locale: "en-US",
      countervalueId: "bitcoin")
    let currency = try await client.currency(for: settings)
    XCTAssertEqual(currency.ticker, "usd")
    XCTAssertEqual(currency.usdRate, 0.00002)
  }

  func testAFailedSyncWithAnUnchangedBalanceKeepsThePreviousTime() throws {
    let suite = "market-widget-tests.\(UUID())"
    let defaults = try XCTUnwrap(UserDefaults(suiteName: suite))
    defer { defaults.removePersistentDomain(forName: suite) }
    balance().save(to: defaults)

    var unchanged = balance()
    unchanged.updatedAt += 60_000
    XCTAssertFalse(unchanged.save(confirmed: false, to: defaults))
    XCTAssertEqual(BalanceWidgetSnapshot.load(from: defaults)?.updatedAt, balance().updatedAt)

    var changed = balance(1_300)
    changed.updatedAt += 60_000
    XCTAssertTrue(changed.save(confirmed: false, to: defaults))
    XCTAssertEqual(BalanceWidgetSnapshot.load(from: defaults)?.updatedAt, changed.updatedAt)

    XCTAssertTrue(unchanged.save(to: defaults))
  }

  func testDepositOpensTheReceiveFlow() throws {
    let url = try XCTUnwrap(BalanceWidgetLink.url(size: "small", action: .deposit))
    XCTAssertEqual(url.host, "receive")
    XCTAssertEqual(query(url)["ajs_prop_source"], "widget")
  }

  private func balance(_ amount: Double = 1_258.93, discreet: Bool = false)
    -> BalanceWidgetSnapshot
  {
    .init(
      enabled: true, balance: amount, changeRatio: 0.0087, points: [1, 2], ticker: "USD",
      isCrypto: false, fractionDigits: 2, locale: "en-US", discreet: discreet,
      updatedAt: 1_700_000_000_000)
  }

  private func settings(_ ticker: String) -> MarketWidgetSettings {
    .init(
      enabled: true, ticker: ticker, isCrypto: false, fractionDigits: 2, locale: "en-US")
  }

  private func query(_ url: URL) -> [String: String] {
    let items = URLComponents(url: url, resolvingAgainstBaseURL: false)?.queryItems ?? []
    return Dictionary(uniqueKeysWithValues: items.map { ($0.name, $0.value ?? "") })
  }

  private func assertUnavailable(_ repository: MarketRepository, ticker: String, id: String) async {
    do {
      _ = try await repository.snapshot(settings: settings(ticker), count: 1, id: id)
      XCTFail("Expected an unavailable market snapshot")
    } catch {}
  }

  private func makeClient(handler: @escaping (URLRequest) throws -> (Int, String)) -> MarketClient {
    StubURLProtocol.handler = handler
    let config = URLSessionConfiguration.ephemeral
    config.protocolClasses = [StubURLProtocol.self]
    return MarketClient(session: URLSession(configuration: config))
  }
}

private final class RequestLog: @unchecked Sendable {
  private let lock = NSLock()
  private var storage = [URL]()

  var urls: [URL] {
    lock.lock()
    defer { lock.unlock() }
    return storage
  }

  func append(_ url: URL) {
    lock.lock()
    defer { lock.unlock() }
    storage.append(url)
  }
}

private final class StubURLProtocol: URLProtocol {
  static var handler: ((URLRequest) throws -> (Int, String))?

  override class func canInit(with request: URLRequest) -> Bool { true }
  override class func canonicalRequest(for request: URLRequest) -> URLRequest { request }

  override func startLoading() {
    do {
      let handler = try XCTUnwrap(Self.handler)
      let (status, body) = try handler(request)
      let isPNG = request.url?.pathExtension == "png"
      let response = try XCTUnwrap(
        HTTPURLResponse(
          url: XCTUnwrap(request.url), statusCode: status, httpVersion: nil,
          headerFields: isPNG ? ["Content-Type": "image/png"] : nil))
      client?.urlProtocol(self, didReceive: response, cacheStoragePolicy: .notAllowed)
      client?.urlProtocol(
        self, didLoad: isPNG ? Data(base64Encoded: body) ?? Data() : Data(body.utf8))
      client?.urlProtocolDidFinishLoading(self)
    } catch {
      client?.urlProtocol(self, didFailWithError: error)
    }
  }

  override func stopLoading() {}
}
