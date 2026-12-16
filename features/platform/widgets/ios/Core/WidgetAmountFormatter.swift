import Foundation

struct WidgetAmountFormatter {
  let ticker: String
  let isCrypto: Bool
  let fractionDigits: Int
  let locale: Locale

  init(ticker: String, isCrypto: Bool, fractionDigits: Int, locale: String) {
    self.ticker = ticker
    self.isCrypto = isCrypto
    self.fractionDigits = fractionDigits
    self.locale = Locale(identifier: locale)
  }

  var decimalSeparator: String { locale.decimalSeparator ?? "." }

  func string(_ value: Double?) -> String {
    guard let value else { return "—" }
    let precision = max(0, min(8, fractionDigits))
    let digits = value > 0 && value < 0.01 ? max(precision, 6) : precision
    if isCrypto {
      let number = value.formatted(.number.precision(.fractionLength(0...digits)).locale(locale))
      return "\(number) \(ticker)"
    }
    return value.formatted(
      .currency(code: ticker).precision(.fractionLength(digits)).locale(locale))
  }

  var masked: String {
    if isCrypto { return "•••• \(ticker)" }
    let formatter = NumberFormatter()
    formatter.numberStyle = .currency
    formatter.locale = locale
    formatter.currencyCode = ticker
    return "\(formatter.currencySymbol ?? ticker) ••••"
  }

  func percentMagnitude(_ ratio: Double) -> String {
    abs(ratio).formatted(.percent.precision(.fractionLength(2)).locale(locale))
  }

  func signedPercent(_ ratio: Double) -> String {
    ratio.formatted(
      .percent.sign(strategy: .always(includingZero: false)).precision(.fractionLength(2))
        .locale(locale))
  }
}

extension MarketWidgetSettings {
  var formatter: WidgetAmountFormatter {
    .init(ticker: ticker, isCrypto: isCrypto, fractionDigits: fractionDigits, locale: locale)
  }
}
