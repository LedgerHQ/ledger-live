package com.ledger.widgets.core

import android.appwidget.AppWidgetManager
import android.content.ComponentName
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.WritableArray
import org.json.JSONObject
import com.ledger.widgets.balance.BalanceWidgetProvider
import com.ledger.widgets.market.MarketAssetWidgetProvider
import com.ledger.widgets.market.MarketRankingsWidgetProvider
import com.ledger.widgets.market.MarketWidgetProvider
import com.ledger.widgets.quickactions.QuickActionsWidgetProvider

class WidgetsModule(
    private val reactContext: ReactApplicationContext,
) : ReactContextBaseJavaModule(reactContext) {
    private val store = WidgetStore(reactContext)

    companion object {
        const val NAME = "WidgetsModule"
    }

    override fun getName(): String = NAME

    @ReactMethod
    fun updateSettings(
        enabled: Boolean,
        ticker: String,
        countervalueId: String,
        isCrypto: Boolean,
        fractionDigits: Double,
        locale: String,
    ) {
        val settings = MarketWidgetSettings(enabled, ticker, isCrypto, fractionDigits.toInt(), locale, countervalueId)
        if (store.saveMarketSettings(settings)) MarketWidgetProvider.updateAll(reactContext)
    }

    @ReactMethod
    fun updateBalance(snapshot: String) {
        val balance = BalanceWidgetSnapshot.fromJson(snapshot) ?: return
        val confirmed = runCatching { JSONObject(snapshot).optBoolean("confirmed", true) }.getOrDefault(true)
        if (!store.saveBalance(balance, confirmed)) return
        BalanceWidgetProvider.updateAll(reactContext)
        QuickActionsWidgetProvider.updateAll(reactContext)
    }

    @ReactMethod
    fun syncInstalledWidgets(promise: Promise) {
        try {
            val (added, removed) = store.syncInstalled(installedWidgets())
            promise.resolve(Arguments.createMap().apply {
                putArray("added", added.toWritable())
                putArray("removed", removed.toWritable())
            })
        } catch (error: Exception) {
            promise.reject("widgets_unavailable", error)
        }
    }

    private fun installedWidgets(): List<InstalledWidget> {
        val manager = AppWidgetManager.getInstance(reactContext)
        val providers = listOf(
            Triple(MarketAssetWidgetProvider::class.java, "market", "asset"),
            Triple(MarketRankingsWidgetProvider::class.java, "market", "rankings"),
            Triple(BalanceWidgetProvider::class.java, "balance", "balance"),
            Triple(QuickActionsWidgetProvider::class.java, "wallet", "wallet"),
        )
        return providers.flatMap { (provider, widget, kind) ->
            manager.getAppWidgetIds(ComponentName(reactContext, provider)).map { id ->
                val options = manager.getAppWidgetOptions(id)
                InstalledWidget(
                    id,
                    widget,
                    WidgetRender.sizeName(
                        options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH),
                        options.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT),
                        kind,
                    ),
                )
            }
        }
    }

    private fun List<InstalledWidget>.toWritable(): WritableArray = Arguments.createArray().also { array ->
        forEach { array.pushMap(Arguments.createMap().apply { putString("widget", it.widget); putString("size", it.size) }) }
    }
}
