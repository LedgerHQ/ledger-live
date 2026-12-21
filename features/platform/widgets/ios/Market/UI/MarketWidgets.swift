import AppIntents
import SwiftUI
import WidgetKit

struct MarketEntry: TimelineEntry {
  let date: Date
  let state: State

  enum State {
    case needsWallet, disabled, unavailable
    case quotes([MarketQuote], MarketWidgetSettings, cachedAt: Date?)
  }

  static func preview(count: Int) -> Self {
    let examples: [(String, String, String, Double, Double)] = [
      ("bitcoin", "Bitcoin", "btc", 59_392.32, 2.32),
      ("ethereum", "Ethereum", "eth", 2_943.43, 1.32),
      ("solana", "Solana", "sol", 72.32, -12.32),
      ("ripple", "XRP", "xrp", 0.89, 0.19),
      ("cardano", "Cardano", "ada", 0.32, -1.20),
      ("dogecoin", "Dogecoin", "doge", 0.19, 1.75),
    ]
    let selected = count == 1 ? Array(examples[1...1]) : Array(examples.prefix(count))
    let quotes = selected.map { id, name, ticker, price, change in
      let values: [Double] =
        change < 0
        ? [9, 8, 9, 6, 2, 3, 5, 7, 6, 9, 7, 8] : [4, 5, 4, 7, 7, 4, 8, 7, 8, 6, 9, 10]
      return MarketQuote(
        asset: .init(
          id: id, ledgerIds: [id], name: name, ticker: ticker,
          price: price, priceChangePercentage24h: change, updatedAt: nil),
        price: price,
        points: values.enumerated().map { .init(timestamp: Double($0.offset), price: $0.element) },
        icon: UIImage(named: "preview-\(id)")?.pngData(),
        iconSource: URL(string: "https://\(MarketClient.iconHost)/\(ticker.uppercased()).png"))
    }
    let settings = MarketWidgetSettings(
      enabled: true, ticker: "USD", isCrypto: false, fractionDigits: 2, locale: "en-US")
    return Self(date: .now, state: .quotes(quotes, settings, cachedAt: nil))
  }

  static func load(count: Int, id: String? = nil) async -> Self {
    guard let settings = MarketWidgetSettings.load() else {
      return Self(date: .now, state: .needsWallet)
    }
    guard settings.enabled else { return Self(date: .now, state: .disabled) }
    guard
      let result = try? await MarketRepository().snapshot(settings: settings, count: count, id: id)
    else { return Self(date: .now, state: .unavailable) }
    guard MarketWidgetSettings.load() == settings else {
      return Self(date: .now, state: .unavailable)
    }
    return Self(
      date: .now,
      state: .quotes(
        result.snapshot.quotes, settings,
        cachedAt: result.isCached ? result.snapshot.date : nil))
  }

  var timeline: Timeline<Self> {
    switch state {
    case .disabled, .needsWallet:
      return Timeline(entries: [self], policy: .never)
    case .quotes(_, _, let cachedAt?):
      let expiration = cachedAt.addingTimeInterval(MarketRepository.cacheLifetime)
      return Timeline(
        entries: [self, .init(date: expiration, state: .unavailable)],
        policy: .after(min(expiration, date.addingTimeInterval(15 * 60))))
    case .quotes:
      let expiration = date.addingTimeInterval(MarketRepository.cacheLifetime)
      return Timeline(
        entries: [self, .init(date: expiration, state: .unavailable)],
        policy: .after(date.addingTimeInterval(30 * 60)))
    case .unavailable:
      return Timeline(entries: [self], policy: .after(date.addingTimeInterval(15 * 60)))
    }
  }
}

struct SmallMarketProvider: AppIntentTimelineProvider {
  func placeholder(in context: Context) -> MarketEntry { .preview(count: 1) }

  func snapshot(for configuration: SelectMarketAssetIntent, in context: Context) async
    -> MarketEntry
  {
    if context.isPreview { return placeholder(in: context) }
    return await .load(count: 1, id: configuration.selectedAssetID)
  }

  func timeline(for configuration: SelectMarketAssetIntent, in context: Context) async -> Timeline<
    MarketEntry
  > {
    await MarketEntry.load(count: 1, id: configuration.selectedAssetID)
      .timeline
  }
}

struct RankedMarketProvider: TimelineProvider {
  private func count(for family: WidgetFamily) -> Int { family == .systemMedium ? 3 : 6 }

  func placeholder(in context: Context) -> MarketEntry {
    .preview(count: count(for: context.family))
  }

  func getSnapshot(in context: Context, completion: @escaping (MarketEntry) -> Void) {
    if context.isPreview {
      completion(placeholder(in: context))
      return
    }
    Task { await completion(.load(count: count(for: context.family))) }
  }

  func getTimeline(in context: Context, completion: @escaping (Timeline<MarketEntry>) -> Void) {
    Task { await completion(MarketEntry.load(count: count(for: context.family)).timeline) }
  }
}

struct MarketAssetWidget: Widget {
  var body: some WidgetConfiguration {
    AppIntentConfiguration(
      kind: MarketWidgetSettings.smallKind, intent: SelectMarketAssetIntent.self,
      provider: SmallMarketProvider()
    ) { entry in
      MarketWidgetView(entry: entry)
    }
    .configurationDisplayName("Market Asset")
    .description("Track the price and 1-day change of a crypto asset.")
    .supportedFamilies([.systemSmall])
    .contentMarginsDisabled()
  }
}

struct MarketRankingsWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: MarketWidgetSettings.rankedKind, provider: RankedMarketProvider()) {
      entry in
      MarketWidgetView(entry: entry)
    }
    .configurationDisplayName("Market Rankings")
    .description("Follow the top crypto assets by market cap and their 1-day trends.")
    .supportedFamilies([.systemMedium, .systemLarge, .systemExtraLarge])
    .contentMarginsDisabled()
  }
}

struct MarketSpikeEntry: TimelineEntry {
  let date: Date
  let lines: [String]
}

struct MarketSpikeProvider: AppIntentTimelineProvider {
  func placeholder(in context: Context) -> MarketSpikeEntry {
    .init(date: .now, lines: ["Top assets"])
  }

  func snapshot(for configuration: SelectMarketAssetsIntent, in context: Context) async
    -> MarketSpikeEntry
  {
    entry(for: configuration, family: context.family)
  }

  func timeline(for configuration: SelectMarketAssetsIntent, in context: Context) async
    -> Timeline<MarketSpikeEntry>
  {
    Timeline(entries: [entry(for: configuration, family: context.family)], policy: .never)
  }

  private func entry(for configuration: SelectMarketAssetsIntent, family: WidgetFamily)
    -> MarketSpikeEntry
  {
    let header = "\(family) · \(configuration.showTopAssets ? "top" : "mine")"
    let names = configuration.showTopAssets ? [] : (configuration.assets ?? []).map(\.name)
    return .init(date: .now, lines: [header] + names)
  }
}

struct MarketSpikeWidget: Widget {
  var body: some WidgetConfiguration {
    AppIntentConfiguration(
      kind: "MarketSpike", intent: SelectMarketAssetsIntent.self, provider: MarketSpikeProvider()
    ) { entry in
      VStack(alignment: .leading, spacing: 4) {
        ForEach(Array(entry.lines.enumerated()), id: \.offset) { Text($0.element).font(.caption) }
      }
      .containerBackground(.black, for: .widget)
    }
    .configurationDisplayName("Market (spike)")
    .description("Asset search and multi-select spike.")
    .supportedFamilies([.systemSmall, .systemMedium, .systemLarge])
  }
}
