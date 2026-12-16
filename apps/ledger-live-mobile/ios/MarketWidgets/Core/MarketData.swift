import Foundation
import ImageIO
import UniformTypeIdentifiers

struct MarketAsset: Codable, Identifiable {
  let id: String
  let ledgerIds: [String]?
  let name: String
  let ticker: String
  let price: Double?
  let priceChangePercentage24h: Double?
  let updatedAt: String?

  func destination(size: String) -> URL? {
    guard let ledgerIDs = ledgerIds, let first = ledgerIDs.first else { return nil }
    let ledgerID = ledgerIDs.contains(id) ? id : first
    return MarketWidgetLink.url(path: "/\(ledgerID)", size: size, assetID: id)
  }
}

enum MarketWidgetSize {
  static func name(forFamily family: String) -> String? {
    switch family {
    case "systemSmall": "small"
    case "systemMedium": "large"
    case "systemLarge", "systemExtraLarge": "xlarge"
    default: nil
    }
  }
}

enum WidgetLink {
  static func url(
    host: String, path: String = "", widget: String, size: String, extra: [String: String] = [:]
  ) -> URL? {
    let trackData = extra.merging(["widget": widget, "size": size]) { _, fixed in fixed }
    guard
      let json = try? JSONSerialization.data(withJSONObject: trackData, options: [.sortedKeys])
    else { return nil }

    var components = URLComponents()
    components.scheme = "ledgerwallet"
    components.host = host
    components.path = path
    components.queryItems = [
      URLQueryItem(name: "ajs_prop_source", value: "widget"),
      URLQueryItem(name: "ajs_prop_campaign", value: widget),
      URLQueryItem(name: "ajs_prop_track_data", value: String(decoding: json, as: UTF8.self)),
    ]
    return components.url
  }
}

enum MarketWidgetLink {
  static func url(path: String = "", size: String, assetID: String? = nil) -> URL? {
    WidgetLink.url(
      host: "market", path: path, widget: "market", size: size,
      extra: assetID.map { ["asset": $0] } ?? [:])
  }
}

struct MarketPoint: Codable, Equatable {
  let timestamp: Double
  let price: Double

  init(from decoder: Decoder) throws {
    var values = try decoder.unkeyedContainer()
    timestamp = try values.decode(Double.self)
    price = try values.decode(Double.self)
  }

  init(timestamp: Double, price: Double) {
    self.timestamp = timestamp
    self.price = price
  }

  func encode(to encoder: Encoder) throws {
    var values = encoder.unkeyedContainer()
    try values.encode(timestamp)
    try values.encode(price)
  }
}

struct MarketIconEntry: Decodable {
  let icon: String
}

typealias MarketIconIndex = [String: MarketIconEntry]

struct MarketQuote: Codable, Identifiable {
  var id: String { asset.id }
  let asset: MarketAsset
  let price: Double?
  let points: [MarketPoint]
  let icon: Data?
  let iconSource: URL?

  var cdnIcon: Data? {
    iconSource.map(MarketClient.isIconURL) == true ? icon : nil
  }
}

struct MarketSnapshot: Codable {
  let date: Date
  let quotes: [MarketQuote]
}

struct MarketQuoteCurrency {
  let ticker: String
  let usdRate: Double

  static func resolve(ticker: String, isCrypto: Bool, supported: [String]?) -> String {
    if ticker == "usd" { return ticker }
    if isCrypto || supported?.contains(where: { $0.lowercased() == ticker }) == false {
      return "usd"
    }
    return ticker
  }
}

enum MarketDataError: Error {
  case invalidURL
  case invalidResponse
  case regionUnavailable
  case noRate
  case noQuotes
}

struct MarketClient {
  private static let endpoint = URL(string: "https://countervalues.live.ledger.com")!
  static let iconHost = "crypto-icons.ledger.com"
  private static let iconFileName = #"^[A-Za-z0-9_-][A-Za-z0-9._-]*\.png$"#
  private let session: URLSession

  init(session: URLSession = MarketClient.widgetSession) {
    self.session = session
  }

  private static let widgetSession: URLSession = {
    let configuration = URLSessionConfiguration.ephemeral
    configuration.timeoutIntervalForRequest = 8
    configuration.timeoutIntervalForResource = 12
    configuration.httpShouldSetCookies = false
    return URLSession(configuration: configuration)
  }()

  func assets(currency: String, count: Int, id: String? = nil, search: String? = nil) async throws
    -> [MarketAsset]
  {
    let assets: [MarketAsset] = try await get(
      Self.assetsURL(currency: currency, count: count, id: id, search: search))
    var seen = Set<String>()
    return Array(assets.filter { seen.insert($0.id).inserted }.prefix(count))
  }

  static func assetsURL(currency: String, count: Int, id: String? = nil, search: String? = nil)
    throws -> URL
  {
    let pageSize = [1, 5, 20, 50].first { $0 >= count } ?? 50
    var query = [
      "page": "0", "pageSize": String(pageSize), "sort": "market-cap-rank", "to": currency,
      "supported": "true",
    ]
    if let id { query["ids"] = id }
    if let search { query["filter"] = search }
    return try url(path: "/v3/markets", query: query)
  }

  func currency(for settings: MarketWidgetSettings) async throws -> MarketQuoteCurrency {
    let ticker = settings.ticker.lowercased()
    let supported: [String]? =
      ticker == "usd" || settings.isCrypto
      ? nil
      : try? await get(Self.url(path: "/v3/supported/markets/chart/to"))
    let requestTicker = MarketQuoteCurrency.resolve(
      ticker: ticker, isCrypto: settings.isCrypto, supported: supported)
    guard requestTicker != ticker else { return .init(ticker: ticker, usdRate: 1) }

    let rates: [String: Double] = try await get(
      Self.url(path: "/v3/spot/simple", query: ["froms": "usd", "to": ticker]))
    guard let rate = rates["USD"] ?? rates["usd"], rate.isFinite, rate > 0 else {
      throw MarketDataError.noRate
    }
    return .init(ticker: requestTicker, usdRate: rate)
  }

  func points(assetID: String, currency: MarketQuoteCurrency) async throws -> [MarketPoint] {
    struct Series: Decodable { let values: [MarketPoint] }
    let series: Series = try await get(Self.chartURL(assetID: assetID, currency: currency.ticker))
    return series.values.sorted { $0.timestamp < $1.timestamp }.map {
      MarketPoint(timestamp: $0.timestamp, price: $0.price * currency.usdRate)
    }
  }

  static func chartURL(assetID: String, currency: String) throws -> URL {
    let segmentCharacters = CharacterSet.alphanumerics.union(CharacterSet(charactersIn: "-._~"))
    guard assetID != ".", assetID != "..",
      let segment = assetID.addingPercentEncoding(withAllowedCharacters: segmentCharacters)
    else { throw MarketDataError.invalidURL }
    return try url(path: "/v3/markets/chart/1d/\(segment)", query: ["to": currency])
  }

  func iconIndex() async throws -> MarketIconIndex {
    guard let url = URL(string: "https://\(Self.iconHost)/index.json") else {
      throw MarketDataError.invalidURL
    }
    return try await get(url)
  }

  static func iconURL(ledgerIds: [String]?, index: MarketIconIndex) -> URL? {
    guard let file = ledgerIds?.lazy.compactMap({ index[$0]?.icon }).first,
      file.range(of: iconFileName, options: .regularExpression) != nil
    else { return nil }
    return URL(string: "https://\(iconHost)/\(file)")
  }

  func icon(_ url: URL?) async throws -> Data? {
    guard let url, Self.isIconURL(url) else { return nil }
    let (bytes, response) = try await session.bytes(from: url, delegate: IconRedirectDelegate())
    let maxBytes = 256_000
    guard let http = response as? HTTPURLResponse, (200..<300).contains(http.statusCode),
      let finalURL = http.url, Self.isIconURL(finalURL),
      http.mimeType?.hasPrefix("image/") == true, response.expectedContentLength <= maxBytes
    else {
      bytes.task.cancel()
      return nil
    }
    var data = Data()
    for try await byte in bytes {
      guard data.count < maxBytes else {
        bytes.task.cancel()
        return nil
      }
      data.append(byte)
    }
    guard let source = CGImageSourceCreateWithData(data as CFData, nil),
      let thumbnail = CGImageSourceCreateThumbnailAtIndex(
        source, 0,
        [
          kCGImageSourceCreateThumbnailFromImageAlways: true,
          kCGImageSourceThumbnailMaxPixelSize: 120,
        ] as CFDictionary)
    else { return nil }
    let result = NSMutableData()
    guard
      let encoder = CGImageDestinationCreateWithData(
        result, UTType.png.identifier as CFString, 1, nil)
    else { return nil }
    CGImageDestinationAddImage(encoder, thumbnail, nil)
    return CGImageDestinationFinalize(encoder) ? result as Data : nil
  }

  private final class IconRedirectDelegate: NSObject, URLSessionTaskDelegate {
    func urlSession(
      _ session: URLSession, task: URLSessionTask,
      willPerformHTTPRedirection response: HTTPURLResponse,
      newRequest request: URLRequest,
      completionHandler: @escaping (URLRequest?) -> Void
    ) {
      completionHandler(request.url.map(MarketClient.isIconURL) == true ? request : nil)
    }
  }

  static func isIconURL(_ url: URL) -> Bool {
    url.scheme == "https" && url.host == iconHost && url.user == nil && url.password == nil
      && url.port == nil
  }

  private func get<T: Decodable>(_ url: URL) async throws -> T {
    var request = URLRequest(url: url)
    request.setValue("application/json", forHTTPHeaderField: "Accept")
    let (data, response) = try await session.data(for: request)
    guard let http = response as? HTTPURLResponse else { throw MarketDataError.invalidResponse }
    if http.statusCode == 451 { throw MarketDataError.regionUnavailable }
    guard (200..<300).contains(http.statusCode) else { throw MarketDataError.invalidResponse }
    return try JSONDecoder().decode(T.self, from: data)
  }

  private static func url(path: String, query: [String: String] = [:]) throws -> URL {
    var components = URLComponents(url: endpoint, resolvingAgainstBaseURL: false)
    components?.percentEncodedPath = path
    if !query.isEmpty {
      components?.queryItems = query.sorted { $0.key < $1.key }.map(URLQueryItem.init)
    }
    guard let url = components?.url else { throw MarketDataError.invalidURL }
    return url
  }
}
