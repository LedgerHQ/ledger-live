import SwiftUI
import WidgetKit

struct MarketWidgetView: View {
  @Environment(\.widgetFamily) private var environmentFamily
  /// Tests set the size: WidgetKit's environment value cannot be set outside a widget.
  var familyOverride: WidgetFamily? = nil
  private var family: WidgetFamily { familyOverride ?? environmentFamily }
  @Environment(\.colorScheme) private var colorScheme
  let entry: MarketEntry

  private var palette: WidgetPalette {
    .init(dark: colorScheme == .dark)
  }

  private var sizeName: String {
    MarketWidgetSize.name(forFamily: String(describing: family)) ?? "large"
  }

  private var marketURL: URL {
    MarketWidgetLink.url(size: sizeName) ?? URL(string: "ledgerwallet://market")!
  }

  private func destination(of quote: MarketQuote) -> URL {
    quote.asset.destination(size: sizeName) ?? marketURL
  }

  var body: some View {
    Group {
      switch entry.state {
      case .quotes(let quotes, let settings, let cachedAt):
        let stale = cachedAt != nil
        if family == .systemSmall, let quote = quotes.first {
          small(quote, settings: settings, stale: stale)
            .widgetURL(destination(of: quote))
        } else {
          VStack(spacing: 0) {
            ForEach(quotes) { quote in
              if quote.id != quotes.first?.id { Spacer(minLength: 2) }
              Link(destination: destination(of: quote)) {
                row(quote, settings: settings, stale: stale)
              }
            }
            if stale { staleLabel }
          }
          .widgetURL(marketURL)
        }
      case .needsWallet:
        message("Open Ledger Wallet to set up Market.")
      case .disabled:
        message("Open Ledger Wallet to check Market availability.")
      case .unavailable:
        message("Market data is unavailable.")
      }
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity)
    .padding(12)
    .containerBackground(palette.canvas, for: .widget)
  }

  private func message(_ message: LocalizedStringKey) -> some View {
    VStack(alignment: .leading, spacing: 6) {
      Text("Market")
        .font(.custom("Inter-SemiBold", size: 16))
        .foregroundStyle(palette.base)
      Text(message)
        .font(.custom("Inter-Medium", size: 12))
        .foregroundStyle(palette.muted)
    }
    .frame(maxWidth: .infinity, alignment: .leading)
    .widgetURL(marketURL)
  }

  private var staleLabel: some View {
    Text("Last available data")
      .font(.custom("Inter-Medium", size: 9))
      .foregroundStyle(palette.muted)
      .lineLimit(1)
  }

  private func small(_ quote: MarketQuote, settings: MarketWidgetSettings, stale: Bool) -> some View
  {
    VStack(alignment: .leading, spacing: 0) {
      icon(quote, size: 40)
      Spacer(minLength: 4)
      Text(quote.asset.name)
        .font(.custom("Inter-Medium", size: 12))
        .foregroundStyle(palette.muted)
        .lineLimit(1)
      smallPrice(quote.price, settings: settings)
        .lineLimit(1)
        .minimumScaleFactor(0.5)
        .padding(.vertical, 3)
      HStack(spacing: 4) {
        trend(quote, settings: settings, size: 14)
        Text("· 1D")
          .font(.custom("Inter-Medium", size: 14))
          .foregroundStyle(palette.muted)
          .accessibilityHidden(true)
      }
      if stale { staleLabel }
    }
    .frame(maxWidth: .infinity, alignment: .leading)
    .accessibilityElement(children: .combine)
  }

  private func row(_ quote: MarketQuote, settings: MarketWidgetSettings, stale: Bool) -> some View {
    HStack(spacing: 24) {
      HStack(spacing: 12) {
        icon(quote, size: 32)
        VStack(alignment: .leading, spacing: 4) {
          Text(quote.asset.name)
            .font(.custom("Inter-SemiBold", size: 12))
            .foregroundStyle(palette.base)
          Text(quote.asset.ticker.uppercased())
            .font(.custom("Inter-Medium", size: 12))
            .foregroundStyle(palette.muted)
        }
      }
      .frame(minWidth: 120, alignment: .leading)
      WidgetSparkline(
        points: quote.points, color: palette.trend(quote.asset.priceChangePercentage24h)
      )
      .frame(maxWidth: .infinity)
      .frame(height: 40)
      .accessibilityHidden(true)
      VStack(alignment: .trailing, spacing: 4) {
        Text(formattedPrice(quote.price, settings: settings))
          .font(.custom("Inter-SemiBold", size: 12))
          .foregroundStyle(palette.base)
        trend(quote, settings: settings, size: 12)
      }
      .frame(minWidth: 68, alignment: .trailing)
      .minimumScaleFactor(0.7)
    }
    .lineLimit(1)
    .frame(maxWidth: .infinity, maxHeight: stale ? 40 : 42)
    .accessibilityElement(children: .combine)
  }

  @ViewBuilder
  private func icon(_ quote: MarketQuote, size: CGFloat) -> some View {
    Group {
      if let data = quote.cdnIcon, let image = UIImage(data: data) {
        Image(uiImage: image).resizable().scaledToFit()
      } else {
        Circle().fill(palette.muted.opacity(0.2)).overlay {
          Text(String(quote.asset.ticker.prefix(2)).uppercased())
            .font(.custom("Inter-SemiBold", size: size * 0.32))
            .foregroundStyle(palette.base)
        }
      }
    }
    .frame(width: size, height: size)
    .clipShape(Circle())
    .accessibilityHidden(true)
  }

  @ViewBuilder
  private func trend(_ quote: MarketQuote, settings: MarketWidgetSettings, size: CGFloat)
    -> some View
  {
    if let change = quote.asset.priceChangePercentage24h {
      let magnitude = settings.formatter.percentMagnitude(change / 100)
      let signed = settings.formatter.signedPercent(change / 100)
      HStack(spacing: 2) {
        if change != 0 {
          Image(size == 14 ? "trend-16" : "trend-12")
            .renderingMode(.template)
            .rotationEffect(.degrees(change < 0 ? 180 : 0))
            .accessibilityHidden(true)
        }
        Text(magnitude)
          .font(.custom("Inter-Medium", size: size))
      }
      .foregroundStyle(palette.trend(change))
      .accessibilityElement(children: .ignore)
      .accessibilityLabel(Text("1-day change: \(signed)"))
    } else {
      Text("—")
        .font(.custom("Inter-Medium", size: size))
        .foregroundStyle(palette.muted)
        .accessibilityLabel("1-day change unavailable")
    }
  }

  private func formattedPrice(_ price: Double?, settings: MarketWidgetSettings) -> String {
    settings.formatter.string(price)
  }

  private func smallPrice(_ price: Double?, settings: MarketWidgetSettings) -> Text {
    palette.amount(
      formattedPrice(price, settings: settings), decimalSeparator: settings.formatter.decimalSeparator)
  }
}
