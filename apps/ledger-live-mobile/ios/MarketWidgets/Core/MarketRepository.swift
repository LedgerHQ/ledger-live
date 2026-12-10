import Foundation

struct MarketRepository {
  var client = MarketClient()
  var defaults: UserDefaults? = MarketWidgetSettings.sharedDefaults
  var now: () -> Date = Date.init

  static let cacheLifetime: TimeInterval = 3_600
  private static let cacheCapacity = 12
  private static let cacheLock = NSLock()

  private func cachedSnapshots(for key: String) -> [String: MarketSnapshot] {
    defaults?.data(forKey: key).flatMap {
      try? JSONDecoder().decode([String: MarketSnapshot].self, from: $0)
    } ?? [:]
  }

  private func cache(_ snapshot: MarketSnapshot, requestKey: String, key: String) {
    Self.cacheLock.lock()
    defer { Self.cacheLock.unlock() }
    var snapshots = cachedSnapshots(for: key)
    snapshots[requestKey] = snapshot
    let kept = snapshots.sorted { $0.value.date > $1.value.date }.prefix(Self.cacheCapacity)
    if let data = try? JSONEncoder().encode(
      Dictionary(uniqueKeysWithValues: kept.map { ($0.key, $0.value) }))
    {
      defaults?.set(data, forKey: key)
    }
  }

  struct Result {
    let snapshot: MarketSnapshot
    let isCached: Bool
  }

  func snapshot(settings: MarketWidgetSettings, count: Int, id: String? = nil) async throws
    -> Result
  {
    let key = "marketSnapshot.\(settings.ticker).\(settings.isCrypto)"
    let requestKey = "\(count).\(id ?? "default")"
    let recent = cachedSnapshots(for: key)[requestKey].flatMap { snapshot in
      now().timeIntervalSince(snapshot.date) < Self.cacheLifetime ? snapshot : nil
    }

    do {
      let currency = try await client.currency(for: settings)
      let assets = try await client.assets(currency: currency.ticker, count: count, id: id)
      let matches = id.map { selectedID in assets.filter { $0.id == selectedID } } ?? assets
      guard !matches.isEmpty else { throw MarketDataError.noQuotes }

      let cachedIcons = Dictionary(
        uniqueKeysWithValues: (recent?.quotes ?? []).compactMap { quote in
          quote.cdnIcon.map { (quote.id, (data: $0, source: quote.iconSource)) }
        })
      let missingIcon = matches.contains { cachedIcons[$0.id] == nil }
      let iconIndex = missingIcon ? try? await client.iconIndex() : nil

      let quotes = await withTaskGroup(of: (Int, MarketQuote).self) { group in
        for (index, asset) in matches.enumerated() {
          let cached = cachedIcons[asset.id]
          let iconURL =
            cached?.source
            ?? iconIndex.flatMap { MarketClient.iconURL(ledgerIds: asset.ledgerIds, index: $0) }
          group.addTask {
            async let fetchedIcon = cached == nil ? try? self.client.icon(iconURL) : nil
            async let points =
              count > 1
              ? try? self.client.points(assetID: asset.id, currency: currency) : nil
            let fetched = await fetchedIcon
            let icon = cached?.data ?? fetched
            let quote = await MarketQuote(
              asset: asset,
              price: asset.price.map { $0 * currency.usdRate },
              points: points ?? [],
              icon: icon,
              iconSource: icon == nil ? nil : iconURL)
            return (index, quote)
          }
        }
        var ordered = [(Int, MarketQuote)]()
        for await result in group { ordered.append(result) }
        return ordered.sorted { $0.0 < $1.0 }.map(\.1)
      }
      let snapshot = MarketSnapshot(date: now(), quotes: quotes)
      cache(snapshot, requestKey: requestKey, key: key)
      return Result(snapshot: snapshot, isCached: false)
    } catch MarketDataError.regionUnavailable {
      throw MarketDataError.regionUnavailable
    } catch {
      guard let recent else { throw error }
      return Result(snapshot: recent, isCached: true)
    }
  }
}
