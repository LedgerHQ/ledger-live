package com.ledger.widgets

import android.content.Context
import android.view.View
import android.widget.FrameLayout
import android.widget.RemoteViews
import android.widget.TextView
import androidx.test.core.app.ApplicationProvider
import com.ledger.widgets.core.BalanceWidgetSnapshot
import com.ledger.widgets.core.MarketWidgetSettings
import com.ledger.widgets.market.MarketAsset
import com.ledger.widgets.market.MarketQuote

val context: Context get() = ApplicationProvider.getApplicationContext()

/** Inflates the views the way a launcher does, so a view class widgets may not use fails here. */
fun RemoteViews.inflate(): View = apply(context, FrameLayout(context))

fun View.text(id: Int): String = findViewById<TextView>(id).text.toString()

fun View.isShown(id: Int): Boolean = findViewById<View>(id).visibility == View.VISIBLE

val usdSettings = MarketWidgetSettings(
    enabled = true, ticker = "USD", isCrypto = false, fractionDigits = 2, locale = "en-US",
)

fun balance(
    amount: Double = 1_258.93,
    changeRatio: Double? = 0.0087,
    discreet: Boolean = false,
    hasAccounts: Boolean? = true,
    enabled: Boolean = true,
) = BalanceWidgetSnapshot(
    enabled = enabled,
    balance = amount,
    changeRatio = changeRatio,
    points = listOf(1_000.0, 1_100.0, amount),
    ticker = "USD",
    isCrypto = false,
    fractionDigits = 2,
    locale = "en-US",
    discreet = discreet,
    updatedAt = 1_700_000_000_000,
    hasAccounts = hasAccounts,
)

fun quote(
    id: String = "bitcoin",
    name: String = "Bitcoin",
    ticker: String = "btc",
    price: Double = 59_392.32,
    change24h: Double? = 2.32,
) = MarketQuote(
    asset = MarketAsset(id, listOf(id), name, ticker, price, change24h),
    price = price,
    points = listOf(1.0, 2.0, 1.5, 3.0),
    icon = null,
    iconSource = null,
)
