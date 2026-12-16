import Foundation

struct InstalledMarketWidget: Codable, Hashable {
  let widget: String
  let size: String

  init(widget: String, size: String) {
    self.widget = widget
    self.size = size
  }

  init?(kind: String, family: String) {
    let widget: String
    switch kind {
    case MarketWidgetSettings.smallKind, MarketWidgetSettings.rankedKind: widget = "market"
    case BalanceWidgetSnapshot.kind: widget = "balance"
    default: return nil
    }
    guard let size = MarketWidgetSize.name(forFamily: family) else { return nil }
    self.init(widget: widget, size: size)
  }

  var dictionary: [String: String] { ["widget": widget, "size": size] }
}

struct InstalledMarketWidgetChanges: Equatable {
  let added: [InstalledMarketWidget]
  let removed: [InstalledMarketWidget]
}

enum MarketWidgetInstalls {
  private static let storageKey = "installedMarketWidgets"
  private static let lock = NSLock()

  static func changes(previous: [InstalledMarketWidget]?, current: [InstalledMarketWidget])
    -> InstalledMarketWidgetChanges
  {
    let before = counts(previous ?? [])
    let after = counts(current)
    return InstalledMarketWidgetChanges(
      added: excess(of: after, over: before), removed: excess(of: before, over: after))
  }

  @discardableResult
  static func sync(
    current: [InstalledMarketWidget], defaults: UserDefaults? = MarketWidgetSettings.sharedDefaults
  ) -> InstalledMarketWidgetChanges {
    lock.lock()
    defer { lock.unlock() }
    let previous = defaults?.data(forKey: storageKey).flatMap {
      try? JSONDecoder().decode([InstalledMarketWidget].self, from: $0)
    }
    if let data = try? JSONEncoder().encode(current) { defaults?.set(data, forKey: storageKey) }
    return changes(previous: previous, current: current)
  }

  private static func counts(_ widgets: [InstalledMarketWidget]) -> [InstalledMarketWidget: Int] {
    widgets.reduce(into: [:]) { $0[$1, default: 0] += 1 }
  }

  private static func excess(
    of lhs: [InstalledMarketWidget: Int], over rhs: [InstalledMarketWidget: Int]
  ) -> [InstalledMarketWidget] {
    lhs.flatMap { widget, count in
      Array(repeating: widget, count: max(0, count - (rhs[widget] ?? 0)))
    }
    .sorted { ($0.widget, $0.size) < ($1.widget, $1.size) }
  }
}
