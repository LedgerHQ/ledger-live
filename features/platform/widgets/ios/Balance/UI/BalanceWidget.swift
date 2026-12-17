import AppIntents
import SwiftUI
import WidgetKit

struct BalanceEntry: TimelineEntry {
  let date: Date
  let state: State

  enum State {
    case needsWallet, disabled
    case balance(BalanceWidgetSnapshot, hidden: Bool)
  }

  static var preview: Self {
    let snapshot = BalanceWidgetSnapshot(
      enabled: true, balance: 2_258.93, changeRatio: 0.0087,
      points: [7, 6, 7, 6.5, 7.5, 7, 8, 7, 6, 7.5, 9, 8.5, 8, 8.5, 9, 10, 9.5],
      ticker: "USD", isCrypto: false, fractionDigits: 2, locale: "en-US", discreet: false,
      updatedAt: Date.now.timeIntervalSince1970 * 1_000)
    return Self(date: .now, state: .balance(snapshot, hidden: false))
  }

  static func load(from defaults: UserDefaults? = MarketWidgetSettings.sharedDefaults) -> Self {
    guard let snapshot = BalanceWidgetSnapshot.load(from: defaults) else {
      return Self(date: .now, state: .needsWallet)
    }
    guard snapshot.enabled else { return Self(date: .now, state: .disabled) }
    return Self(
      date: .now,
      state: .balance(
        snapshot, hidden: BalanceWidgetVisibility.isHidden(snapshot, defaults: defaults)))
  }
}

struct BalanceProvider: TimelineProvider {
  func placeholder(in context: Context) -> BalanceEntry { .preview }

  func getSnapshot(in context: Context, completion: @escaping (BalanceEntry) -> Void) {
    completion(context.isPreview ? .preview : .load())
  }

  func getTimeline(in context: Context, completion: @escaping (Timeline<BalanceEntry>) -> Void) {
    completion(Timeline(entries: [.load()], policy: .never))
  }
}

struct ToggleBalanceVisibilityIntent: AppIntent {
  static var title: LocalizedStringResource = "Show or hide balance"
  static var isDiscoverable = false

  func perform() async throws -> some IntentResult {
    BalanceWidgetVisibility.toggle()
    return .result()
  }
}

struct BalanceWidgetView: View {
  @Environment(\.widgetFamily) private var environmentFamily
  /// Tests set the size: WidgetKit's environment value cannot be set outside a widget.
  var familyOverride: WidgetFamily? = nil
  private var family: WidgetFamily { familyOverride ?? environmentFamily }
  @Environment(\.colorScheme) private var colorScheme
  let entry: BalanceEntry

  private var palette: WidgetPalette { .init(dark: colorScheme == .dark) }

  private var sizeName: String {
    MarketWidgetSize.name(forFamily: String(describing: family)) ?? "small"
  }

  private func link(_ action: BalanceWidgetLink.Action) -> URL {
    BalanceWidgetLink.url(size: sizeName, action: action) ?? URL(string: "ledgerwallet://portfolio")!
  }

  var body: some View {
    Group {
      switch entry.state {
      case .balance(let snapshot, let hidden):
        content(snapshot, hidden: hidden)
      case .needsWallet:
        message("Open Ledger Wallet to see your balance.")
      case .disabled:
        message("Open Ledger Wallet to check Balance availability.")
      }
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    .padding(12)
    .containerBackground(palette.canvas, for: .widget)
    .widgetURL(link(widgetAction))
  }

  /// Small widgets ignore `Link`, so their whole-widget URL carries the only action.
  var widgetAction: BalanceWidgetLink.Action {
    guard family == .systemSmall, case .balance(let snapshot, _) = entry.state, snapshot.isEmpty
    else { return .open }
    return .deposit
  }

  @ViewBuilder
  private func content(_ snapshot: BalanceWidgetSnapshot, hidden: Bool) -> some View {
    if family == .systemSmall {
      VStack(alignment: .leading, spacing: 0) {
        summary(snapshot, hidden: hidden)
        Spacer(minLength: 8)
        controls(snapshot, hidden: hidden)
      }
    } else {
      HStack(alignment: .bottom, spacing: 0) {
        VStack(alignment: .leading, spacing: 0) {
          summary(snapshot, hidden: hidden)
          Spacer(minLength: 8)
          controls(snapshot, hidden: hidden)
        }
        .layoutPriority(1)
        chart(snapshot)
          .privacySensitive()
          .frame(maxWidth: 173, maxHeight: 89)
          .frame(maxWidth: .infinity, alignment: .trailing)
          .accessibilityHidden(true)
      }
    }
  }

  private func summary(_ snapshot: BalanceWidgetSnapshot, hidden: Bool) -> some View {
    VStack(alignment: .leading, spacing: 4) {
      HStack(spacing: 4) {
        Text("Balance")
        Spacer(minLength: 0)
        Text(snapshot.updatedDate, format: updatedFormat(snapshot))
          .accessibilityLabel(
            Text("Updated \(snapshot.updatedDate.formatted(updatedFormat(snapshot)))"))
      }
      .font(.custom("Inter-Medium", size: 12))
      .foregroundStyle(palette.muted)
      .lineLimit(1)
      amount(snapshot, hidden: hidden)
        .lineLimit(1)
        .minimumScaleFactor(0.5)
        .privacySensitive()
      if !snapshot.isEmpty, let change = snapshot.changeRatio {
        trend(change, formatter: snapshot.formatter)
      }
    }
    .accessibilityElement(children: .combine)
  }

  private func updatedFormat(_ snapshot: BalanceWidgetSnapshot) -> Date.FormatStyle {
    let locale = Locale(identifier: snapshot.locale)
    return Calendar.current.isDateInToday(snapshot.updatedDate)
      ? .dateTime.hour().minute().locale(locale)
      : .dateTime.day().month(.abbreviated).locale(locale)
  }

  private func amount(_ snapshot: BalanceWidgetSnapshot, hidden: Bool) -> Text {
    let formatter = snapshot.formatter
    if hidden && !snapshot.isEmpty {
      return palette.amount(formatter.masked, decimalSeparator: formatter.decimalSeparator)
        .accessibilityLabel("Balance hidden")
    }
    return palette.amount(
      formatter.string(max(0, snapshot.balance)), decimalSeparator: formatter.decimalSeparator)
  }

  private func trend(_ change: Double, formatter: WidgetAmountFormatter) -> some View {
    HStack(spacing: 4) {
      HStack(spacing: 2) {
        if change != 0 {
          Image("trend-16")
            .renderingMode(.template)
            .rotationEffect(.degrees(change < 0 ? 180 : 0))
        }
        Text(formatter.percentMagnitude(change))
      }
      .foregroundStyle(palette.trend(change))
      Text("· 1D").foregroundStyle(palette.muted)
    }
    .font(.custom("Inter-Medium", size: 14))
    .lineLimit(1)
    .accessibilityElement(children: .ignore)
    .accessibilityLabel(Text("1-day change: \(formatter.signedPercent(change))"))
  }

  @ViewBuilder
  private func controls(_ snapshot: BalanceWidgetSnapshot, hidden: Bool) -> some View {
    if snapshot.isEmpty {
      if family == .systemSmall {
        depositLabel
      } else {
        Link(destination: link(.deposit)) { depositLabel }
      }
    } else {
      HStack(spacing: 8) {
        Button(intent: ToggleBalanceVisibilityIntent()) {
          circle(
            Image(hidden ? "eye-cross" : "eye").renderingMode(.template).resizable(),
            selected: hidden)
        }
        .buttonStyle(.plain)
        .accessibilityLabel(hidden ? "Show balance" : "Hide balance")
        if family != .systemSmall {
          Link(destination: link(.refresh)) {
            circle(Image(systemName: "arrow.clockwise").resizable().fontWeight(.medium))
          }
          .accessibilityLabel("Refresh in Ledger Wallet")
        }
      }
    }
  }

  private var depositLabel: some View {
    Text("Deposit")
      .font(.custom("Inter-SemiBold", size: 14))
      .foregroundStyle(palette.base)
      .padding(.horizontal, 16)
      .frame(height: 40)
      .background(palette.control, in: Capsule())
      .accessibilityAddTraits(.isButton)
  }

  private func circle(_ icon: some View, selected: Bool = false) -> some View {
    icon
      .scaledToFit()
      .frame(width: 20, height: 20)
      .foregroundStyle(selected ? palette.canvas : palette.base)
      .frame(width: 40, height: 40)
      .background(selected ? palette.base : palette.control, in: Circle())
  }

  private func chart(_ snapshot: BalanceWidgetSnapshot) -> some View {
    let color = snapshot.isEmpty ? palette.muted : palette.trend(snapshot.changeRatio)
    return WidgetSparkline(
      points: snapshot.points.enumerated().map {
        MarketPoint(timestamp: Double($0.offset), price: $0.element)
      },
      color: color)
  }

  private func message(_ message: LocalizedStringKey) -> some View {
    VStack(alignment: .leading, spacing: 6) {
      Text("Balance")
        .font(.custom("Inter-SemiBold", size: 16))
        .foregroundStyle(palette.base)
      Text(message)
        .font(.custom("Inter-Medium", size: 12))
        .foregroundStyle(palette.muted)
    }
    .frame(maxWidth: .infinity, alignment: .leading)
  }
}

struct BalanceWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: BalanceWidgetSnapshot.kind, provider: BalanceProvider()) { entry in
      BalanceWidgetView(entry: entry)
    }
    .configurationDisplayName("Balance")
    .description("Track the evolution of your balance.")
    .supportedFamilies([.systemSmall, .systemMedium])
    .contentMarginsDisabled()
  }
}
