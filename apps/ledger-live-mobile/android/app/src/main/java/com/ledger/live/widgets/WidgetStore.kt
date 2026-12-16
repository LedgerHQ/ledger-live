package com.ledger.live.widgets

import android.content.Context
import android.content.SharedPreferences
import org.json.JSONArray
import org.json.JSONObject

data class MarketWidgetSettings(
    val enabled: Boolean,
    val ticker: String,
    val isCrypto: Boolean,
    val fractionDigits: Int,
    val locale: String,
) {
    val formatter get() = WidgetAmountFormatter(ticker, isCrypto, fractionDigits, locale)

    fun toJson(): String = JSONObject()
        .put("enabled", enabled)
        .put("ticker", ticker)
        .put("isCrypto", isCrypto)
        .put("fractionDigits", fractionDigits)
        .put("locale", locale)
        .toString()

    companion object {
        fun fromJson(json: String): MarketWidgetSettings? = runCatching {
            val o = JSONObject(json)
            MarketWidgetSettings(
                o.getBoolean("enabled"), o.getString("ticker"), o.getBoolean("isCrypto"),
                o.getInt("fractionDigits"), o.getString("locale"),
            )
        }.getOrNull()
    }
}

data class BalanceWidgetSnapshot(
    val enabled: Boolean,
    val balance: Double,
    val changeRatio: Double?,
    val points: List<Double>,
    val ticker: String,
    val isCrypto: Boolean,
    val fractionDigits: Int,
    val locale: String,
    val discreet: Boolean,
    val updatedAt: Long,
) {
    val isEmpty get() = balance <= 0
    val formatter get() = WidgetAmountFormatter(ticker, isCrypto, fractionDigits, locale)

    fun toJson(): String = JSONObject()
        .put("enabled", enabled)
        .put("balance", balance)
        .put("changeRatio", changeRatio ?: JSONObject.NULL)
        .put("points", JSONArray(points))
        .put("ticker", ticker)
        .put("isCrypto", isCrypto)
        .put("fractionDigits", fractionDigits)
        .put("locale", locale)
        .put("discreet", discreet)
        .put("updatedAt", updatedAt)
        .toString()

    companion object {
        fun fromJson(json: String): BalanceWidgetSnapshot? = runCatching {
            val o = JSONObject(json)
            val points = o.getJSONArray("points")
            BalanceWidgetSnapshot(
                enabled = o.getBoolean("enabled"),
                balance = o.getDouble("balance"),
                changeRatio = if (o.isNull("changeRatio")) null else o.getDouble("changeRatio"),
                points = List(points.length()) { points.getDouble(it) },
                ticker = o.getString("ticker"),
                isCrypto = o.getBoolean("isCrypto"),
                fractionDigits = o.getInt("fractionDigits"),
                locale = o.getString("locale"),
                discreet = o.getBoolean("discreet"),
                updatedAt = o.getLong("updatedAt"),
            )
        }.getOrNull()
    }
}

data class InstalledWidget(val widget: String, val size: String)

class WidgetStore(context: Context) {
    private val prefs: SharedPreferences =
        context.applicationContext.getSharedPreferences("ledger_widgets", Context.MODE_PRIVATE)

    var marketSettings: MarketWidgetSettings?
        get() = prefs.getString(MARKET_SETTINGS, null)?.let(MarketWidgetSettings::fromJson)
        private set(value) = prefs.edit().putString(MARKET_SETTINGS, value?.toJson()).apply()

    fun saveMarketSettings(settings: MarketWidgetSettings): Boolean {
        if (settings == marketSettings) return false
        marketSettings = settings
        return true
    }

    val balance: BalanceWidgetSnapshot?
        get() = prefs.getString(BALANCE, null)?.let(BalanceWidgetSnapshot::fromJson)

    fun saveBalance(snapshot: BalanceWidgetSnapshot): Boolean {
        val previous = balance
        if (snapshot == previous) return false
        prefs.edit().apply {
            if (previous?.discreet != snapshot.discreet) remove(BALANCE_HIDDEN)
            putString(BALANCE, snapshot.toJson())
        }.apply()
        return true
    }

    fun isBalanceHidden(snapshot: BalanceWidgetSnapshot): Boolean =
        if (prefs.contains(BALANCE_HIDDEN)) prefs.getBoolean(BALANCE_HIDDEN, false)
        else snapshot.discreet

    fun toggleBalanceHidden() {
        val snapshot = balance ?: return
        prefs.edit().putBoolean(BALANCE_HIDDEN, !isBalanceHidden(snapshot)).apply()
    }

    fun selectedAsset(appWidgetId: Int): String =
        prefs.getString("$SELECTED_ASSET$appWidgetId", null) ?: DEFAULT_ASSET

    fun selectAsset(appWidgetId: Int, assetId: String) =
        prefs.edit().putString("$SELECTED_ASSET$appWidgetId", assetId).apply()

    fun forgetWidgets(appWidgetIds: IntArray) = prefs.edit().apply {
        appWidgetIds.forEach { remove("$SELECTED_ASSET$it") }
    }.apply()

    fun cachedMarket(key: String): String? = prefs.getString("$MARKET_CACHE$key", null)

    fun cacheMarket(key: String, json: String) =
        prefs.edit().putString("$MARKET_CACHE$key", json).apply()

    @Synchronized
    fun syncInstalled(current: List<InstalledWidget>): Pair<List<InstalledWidget>, List<InstalledWidget>> {
        val previous = prefs.getString(INSTALLED, null)?.let { json ->
            runCatching {
                val array = JSONArray(json)
                List(array.length()) {
                    val o = array.getJSONObject(it)
                    InstalledWidget(o.getString("widget"), o.getString("size"))
                }
            }.getOrNull()
        }
        val encoded = JSONArray(current.map {
            JSONObject().put("widget", it.widget).put("size", it.size)
        })
        prefs.edit().putString(INSTALLED, encoded.toString()).apply()
        return installChanges(previous, current)
    }

    companion object {
        const val DEFAULT_ASSET = "bitcoin"
        private const val MARKET_SETTINGS = "marketWidgetSettings"
        private const val BALANCE = "balanceWidgetSnapshot"
        private const val BALANCE_HIDDEN = "balanceWidgetHidden"
        private const val SELECTED_ASSET = "marketAsset."
        private const val MARKET_CACHE = "marketSnapshot."
        private const val INSTALLED = "installedWidgets"

        fun installChanges(
            previous: List<InstalledWidget>?,
            current: List<InstalledWidget>,
        ): Pair<List<InstalledWidget>, List<InstalledWidget>> {
            val before = (previous ?: emptyList()).groupingBy { it }.eachCount()
            val after = current.groupingBy { it }.eachCount()
            fun excess(a: Map<InstalledWidget, Int>, b: Map<InstalledWidget, Int>) =
                a.flatMap { (widget, count) -> List(maxOf(0, count - (b[widget] ?: 0))) { widget } }
                    .sortedWith(compareBy({ it.widget }, { it.size }))
            return excess(after, before) to excess(before, after)
        }
    }
}
