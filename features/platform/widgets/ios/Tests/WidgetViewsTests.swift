import SwiftUI
import WidgetKit
import XCTest

@testable import Widgets

@MainActor
final class WidgetViewsTests: XCTestCase {
  private let sizes: [(WidgetFamily, CGSize)] = [
    (.systemSmall, CGSize(width: 158, height: 158)),
    (.systemMedium, CGSize(width: 338, height: 158)),
    (.systemLarge, CGSize(width: 338, height: 354)),
  ]

  func testBalanceWidgetRendersEveryStateInBothSizes() {
    let states: [BalanceEntry.State] = [
      .needsWallet, .disabled,
      .balance(balance(), hidden: false),
      .balance(balance(), hidden: true),
      .balance(balance(0), hidden: false),
    ]
    for state in states {
      for (family, size) in sizes.prefix(2) {
        let view = BalanceWidgetView(familyOverride: family, entry: BalanceEntry(date: .now, state: state))
        assertRenders(view, size: size, "\(state) in \(family)")
      }
    }
  }

  func testMarketWidgetsRenderEveryStateInEverySize() {
    let states: [MarketEntry.State] = [.needsWallet, .disabled, .unavailable]
    for (family, size) in sizes {
      let count = family == .systemSmall ? 1 : family == .systemMedium ? 3 : 6
      for entry in states.map({ MarketEntry(date: .now, state: $0) }) + [.preview(count: count)] {
        assertRenders(
          MarketWidgetView(familyOverride: family, entry: entry), size: size,
          "\(entry.state) in \(family)")
      }
    }
  }

  func testTheSmallEmptyBalanceWidgetOpensDepositFromAnywhere() {
    let empty = BalanceEntry(date: .now, state: .balance(balance(0), hidden: false))
    let funded = BalanceEntry(date: .now, state: .balance(balance(), hidden: false))
    XCTAssertEqual(BalanceWidgetView(familyOverride: .systemSmall, entry: empty).widgetAction, .deposit)
    XCTAssertEqual(BalanceWidgetView(familyOverride: .systemMedium, entry: empty).widgetAction, .open)
    XCTAssertEqual(BalanceWidgetView(familyOverride: .systemSmall, entry: funded).widgetAction, .open)
  }

  func testBalanceEntryFollowsTheStoredSnapshot() throws {
    let suite = "widget-views-tests.\(UUID())"
    let defaults = try XCTUnwrap(UserDefaults(suiteName: suite))
    defer { defaults.removePersistentDomain(forName: suite) }

    guard case .needsWallet = BalanceEntry.load(from: defaults).state else {
      return XCTFail("Expected the setup state before the first sync")
    }
    balance(enabled: false).save(to: defaults)
    guard case .disabled = BalanceEntry.load(from: defaults).state else {
      return XCTFail("Expected the disabled state with the flag off")
    }
    balance(discreet: true).save(to: defaults)
    guard case .balance(_, let hidden) = BalanceEntry.load(from: defaults).state else {
      return XCTFail("Expected the balance")
    }
    XCTAssertTrue(hidden)
  }

  func testFreshMarketDataExpiresWithTheCache() {
    let entry = MarketEntry.preview(count: 3)
    let timeline = entry.timeline
    XCTAssertEqual(timeline.entries.count, 2)
    guard case .unavailable = timeline.entries[1].state else {
      return XCTFail("Expected fresh quotes to expire into the unavailable state")
    }
    XCTAssertEqual(
      timeline.entries[1].date.timeIntervalSince(entry.date), MarketRepository.cacheLifetime,
      accuracy: 1)
  }

  private func assertRenders(
    _ view: some View, size: CGSize, _ label: String, file: StaticString = #filePath,
    line: UInt = #line
  ) {
    let renderer = ImageRenderer(content: view.frame(width: size.width, height: size.height))
    renderer.scale = 1
    let image = renderer.uiImage
    XCTAssertNotNil(image, label, file: file, line: line)
    XCTAssertEqual(image?.size, size, label, file: file, line: line)
  }

  private func balance(_ amount: Double = 1_258.93, enabled: Bool = true, discreet: Bool = false)
    -> BalanceWidgetSnapshot
  {
    .init(
      enabled: enabled, balance: amount, changeRatio: amount > 0 ? 0.0087 : nil,
      points: [1_000, 1_100, amount], ticker: "USD", isCrypto: false, fractionDigits: 2,
      locale: "en-US", discreet: discreet, updatedAt: 1_700_000_000_000, hasAccounts: true)
  }
}
