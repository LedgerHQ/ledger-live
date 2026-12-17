package com.ledger.widgets.core

import java.text.DecimalFormatSymbols
import java.text.NumberFormat
import java.util.Currency
import java.util.Locale
import kotlin.math.abs

class WidgetAmountFormatter(
    private val ticker: String,
    private val isCrypto: Boolean,
    private val fractionDigits: Int,
    locale: String,
) {
    private val locale: Locale = Locale.forLanguageTag(locale)

    val decimalSeparator: String get() = DecimalFormatSymbols.getInstance(locale).decimalSeparator.toString()

    fun format(value: Double?): String {
        if (value == null) return "—"
        val precision = fractionDigits.coerceIn(0, 8)
        val digits = if (value > 0 && value < 0.01) maxOf(precision, 6) else precision
        if (isCrypto) {
            val number = NumberFormat.getNumberInstance(locale).apply {
                minimumFractionDigits = 0
                maximumFractionDigits = digits
            }
            return "${number.format(value)} $ticker"
        }
        val currency = runCatching { Currency.getInstance(ticker.uppercase()) }.getOrNull()
            ?: return "${NumberFormat.getNumberInstance(locale).format(value)} $ticker"
        return NumberFormat.getCurrencyInstance(locale).apply {
            this.currency = currency
            minimumFractionDigits = digits
            maximumFractionDigits = digits
        }.format(value)
    }

    val masked: String
        get() {
            if (isCrypto) return "•••• $ticker"
            val symbol = runCatching { Currency.getInstance(ticker.uppercase()).getSymbol(locale) }
                .getOrDefault(ticker)
            return "$symbol ••••"
        }

    fun signedPercent(ratio: Double): String {
        val magnitude = percentMagnitude(ratio)
        return if (ratio > 0) "+$magnitude" else if (ratio < 0) "-$magnitude" else magnitude
    }

    fun percentMagnitude(ratio: Double): String =
        NumberFormat.getPercentInstance(locale).apply {
            minimumFractionDigits = 2
            maximumFractionDigits = 2
        }.format(abs(ratio))
}
