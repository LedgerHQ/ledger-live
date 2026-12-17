import Foundation

struct BalanceWidgetSnapshot: Codable, Equatable {
  static let kind = "BalanceWidget"
  private static let storageKey = "balanceWidgetSnapshot"

  let enabled: Bool
  let balance: Double
  let changeRatio: Double?
  let points: [Double]
  let ticker: String
  let isCrypto: Bool
  let fractionDigits: Int
  let locale: String
  let discreet: Bool
  var updatedAt: Double
  var hasAccounts: Bool? = nil

  var updatedDate: Date { Date(timeIntervalSince1970: updatedAt / 1_000) }
  var isEmpty: Bool { balance <= 0 }

  var formatter: WidgetAmountFormatter {
    .init(ticker: ticker, isCrypto: isCrypto, fractionDigits: fractionDigits, locale: locale)
  }

  static func load(from defaults: UserDefaults? = MarketWidgetSettings.sharedDefaults) -> Self? {
    guard let data = defaults?.data(forKey: storageKey) else { return nil }
    return try? JSONDecoder().decode(Self.self, from: data)
  }

  /// `confirmed` is false after a failed sync: an unchanged balance then keeps its previous time.
  @discardableResult
  func save(
    confirmed: Bool = true, to defaults: UserDefaults? = MarketWidgetSettings.sharedDefaults
  ) -> Bool {
    guard let defaults else { return false }
    let previous = Self.load(from: defaults)
    var snapshot = self
    if !confirmed, let previous, previous.isSameData(as: self) {
      snapshot.updatedAt = previous.updatedAt
    }
    guard snapshot != previous, let data = try? JSONEncoder().encode(snapshot) else { return false }
    if previous?.discreet != snapshot.discreet { BalanceWidgetVisibility.reset(defaults: defaults) }
    defaults.set(data, forKey: Self.storageKey)
    return true
  }
}

extension BalanceWidgetSnapshot {
  fileprivate func isSameData(as other: Self) -> Bool {
    var aligned = other
    aligned.updatedAt = updatedAt
    return aligned == self
  }
}

enum BalanceWidgetVisibility {
  private static let storageKey = "balanceWidgetHidden"

  static func isHidden(
    _ snapshot: BalanceWidgetSnapshot, defaults: UserDefaults? = MarketWidgetSettings.sharedDefaults
  ) -> Bool {
    defaults?.object(forKey: storageKey) as? Bool ?? snapshot.discreet
  }

  static func toggle(defaults: UserDefaults? = MarketWidgetSettings.sharedDefaults) {
    guard let snapshot = BalanceWidgetSnapshot.load(from: defaults) else { return }
    defaults?.set(!isHidden(snapshot, defaults: defaults), forKey: storageKey)
  }

  static func reset(defaults: UserDefaults?) {
    defaults?.removeObject(forKey: storageKey)
  }
}

enum BalanceWidgetLink {
  enum Action: String {
    case open, refresh, deposit
  }

  static func url(size: String, action: Action) -> URL? {
    WidgetLink.url(
      host: action == .deposit ? "receive" : "portfolio", widget: "balance", size: size,
      extra: ["action": action.rawValue])
  }
}
