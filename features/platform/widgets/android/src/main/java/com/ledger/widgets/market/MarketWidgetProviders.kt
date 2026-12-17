package com.ledger.widgets.market

import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Paint
import android.graphics.Typeface
import android.os.Build
import android.os.Bundle
import android.util.Log
import android.util.TypedValue
import android.view.View
import android.widget.RemoteViews
import com.ledger.widgets.R
import java.util.concurrent.ConcurrentHashMap
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import kotlinx.coroutines.withTimeoutOrNull
import kotlin.math.ceil
import com.ledger.widgets.core.MarketWidgetSettings
import com.ledger.widgets.core.WidgetLink
import com.ledger.widgets.core.WidgetRender
import com.ledger.widgets.core.WidgetStore

private val widgetScope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

private val refreshGenerations = ConcurrentHashMap<Int, Int>()

private const val RECEIVER_BUDGET_MS = 9_000L
private const val TAG = "MarketWidget"

abstract class MarketWidgetProvider : AppWidgetProvider() {
    protected abstract val kind: String

    protected abstract suspend fun render(
        context: Context,
        settings: MarketWidgetSettings,
        appWidgetId: Int,
        size: String,
    ): RemoteViews

    override fun onUpdate(context: Context, manager: AppWidgetManager, appWidgetIds: IntArray) {
        refresh(context, manager, appWidgetIds)
    }

    override fun onAppWidgetOptionsChanged(
        context: Context,
        manager: AppWidgetManager,
        appWidgetId: Int,
        newOptions: Bundle,
    ) {
        refresh(context, manager, intArrayOf(appWidgetId))
    }

    override fun onDeleted(context: Context, appWidgetIds: IntArray) {
        WidgetStore(context).forgetWidgets(appWidgetIds)
    }

    private fun refresh(context: Context, manager: AppWidgetManager, appWidgetIds: IntArray) {
        val pending = goAsync()
        widgetScope.launch {
            try {
                appWidgetIds.forEach { id ->
                    val generation = refreshGenerations.merge(id, 1, Int::plus)
                    val size = sizeOf(manager, id)
                    val views = withTimeoutOrNull(RECEIVER_BUDGET_MS / appWidgetIds.size) {
                        build(context, id, size)
                    } ?: unavailable(context, size).also { Log.w(TAG, "Market widget update timed out") }
                    if (refreshGenerations[id] == generation) manager.updateAppWidget(id, views)
                }
            } finally {
                pending.finish()
            }
        }
    }

    private suspend fun build(context: Context, appWidgetId: Int, size: String): RemoteViews {
        val link = WidgetLink.uri("market", widget = "market", size = size)
        val settings = WidgetStore(context).marketSettings
            ?: return WidgetRender.message(context, R.string.widget_market_title, R.string.widget_market_needs_wallet, link)
        if (!settings.enabled) {
            return WidgetRender.message(context, R.string.widget_market_title, R.string.widget_market_disabled, link)
        }
        return runCatching { render(context, settings, appWidgetId, size) }
            .getOrElse { error ->
                Log.w(TAG, "Market widget update failed", error)
                unavailable(context, size)
            }
    }

    private fun unavailable(context: Context, size: String) = WidgetRender.message(
        context, R.string.widget_market_title, R.string.widget_market_unavailable,
        WidgetLink.uri("market", widget = "market", size = size),
    )

    private fun sizeOf(manager: AppWidgetManager, appWidgetId: Int): String {
        val options = manager.getAppWidgetOptions(appWidgetId)
        return WidgetRender.sizeName(
            options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH),
            options.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT),
            kind,
        )
    }

    companion object {
        fun updateAll(context: Context) {
            listOf(MarketAssetWidgetProvider::class.java, MarketRankingsWidgetProvider::class.java)
                .forEach { provider ->
                    val ids = AppWidgetManager.getInstance(context)
                        .getAppWidgetIds(ComponentName(context, provider))
                    if (ids.isEmpty()) return@forEach
                    context.sendBroadcast(
                        Intent(context, provider)
                            .setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE)
                            .putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids),
                    )
                }
        }
    }
}

class MarketAssetWidgetProvider : MarketWidgetProvider() {
    override val kind = "asset"

    override suspend fun render(
        context: Context,
        settings: MarketWidgetSettings,
        appWidgetId: Int,
        size: String,
    ): RemoteViews {
        val store = WidgetStore(context)
        val result = MarketRepository(store).snapshot(settings, 1, store.selectedAsset(appWidgetId))
        return views(context, result.snapshot.quotes.first(), settings, result.isCached, size)
    }

    companion object {
        fun views(
            context: Context,
            quote: MarketQuote,
            settings: MarketWidgetSettings,
            isCached: Boolean,
            size: String,
        ): RemoteViews = RemoteViews(context.packageName, R.layout.widget_market_small).apply {
            val formatter = settings.formatter
            setImageViewBitmap(R.id.asset_icon, WidgetRender.icon(context, quote, 40))
            setTextViewText(R.id.asset_name, quote.asset.name)
            setTextViewText(
                R.id.asset_price,
                WidgetRender.amount(context, formatter.format(quote.price), formatter.decimalSeparator),
            )
            WidgetRender.trend(context, this, quote.asset.change24h?.div(100), formatter)
            setViewVisibility(R.id.stale_label, if (isCached) View.VISIBLE else View.GONE)
            val link = quote.asset.destination(size) ?: WidgetLink.uri("market", widget = "market", size = size)
            setOnClickPendingIntent(R.id.widget_root, WidgetRender.open(context, link))
        }
    }
}

class MarketRankingsWidgetProvider : MarketWidgetProvider() {
    override val kind = "rankings"

    override suspend fun render(
        context: Context,
        settings: MarketWidgetSettings,
        appWidgetId: Int,
        size: String,
    ): RemoteViews {
        val count = if (size == "xlarge") 6 else 3
        val result = MarketRepository(WidgetStore(context)).snapshot(settings, count)
        val widthDp = AppWidgetManager.getInstance(context).getAppWidgetOptions(appWidgetId)
            .getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH)
        return views(context, result.snapshot.quotes, settings, result.isCached, size, widthDp)
    }

    companion object {
        private const val ROW_FIXED_WIDTH_DP = 24 + 32 + 12 + 24 + 68
        private const val MIN_NAME_WIDTH_DP = 56
        private const val MAX_NAME_WIDTH_DP = 104

        private fun nameColumnWidthDp(context: Context, quotes: List<MarketQuote>): Int {
            val metrics = context.resources.displayMetrics
            val paint = Paint().apply {
                textSize = TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP, 12f, metrics)
                typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
            }
            val widest = quotes.flatMap { listOf(it.asset.name, it.asset.ticker.uppercase()) }
                .maxOfOrNull { paint.measureText(it) } ?: 0f
            return ceil(widest / metrics.density).toInt().coerceIn(MIN_NAME_WIDTH_DP, MAX_NAME_WIDTH_DP)
        }

        fun views(
            context: Context,
            quotes: List<MarketQuote>,
            settings: MarketWidgetSettings,
            isCached: Boolean,
            size: String,
            widthDp: Int,
        ): RemoteViews {
            val nameWidthDp = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                nameColumnWidthDp(context, quotes)
            } else {
                MAX_NAME_WIDTH_DP
            }
            val sparklineWidthDp = (widthDp - ROW_FIXED_WIDTH_DP - nameWidthDp).coerceIn(40, 240)
            val formatter = settings.formatter
            return RemoteViews(context.packageName, R.layout.widget_market_rankings).apply {
                removeAllViews(R.id.rows)
                quotes.forEach { quote ->
                    val row = RemoteViews(context.packageName, R.layout.widget_market_row).apply {
                        setImageViewBitmap(R.id.row_icon, WidgetRender.icon(context, quote, 32))
                        setTextViewText(R.id.row_name, quote.asset.name)
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                            setViewLayoutWidth(R.id.row_name_column, nameWidthDp.toFloat(), TypedValue.COMPLEX_UNIT_DIP)
                        }
                        setTextViewText(R.id.row_ticker, quote.asset.ticker.uppercase())
                        setTextViewText(R.id.row_price, formatter.format(quote.price))
                        val change = quote.asset.change24h?.div(100)
                        WidgetRender.trend(context, this, change, formatter, prefix = "row")
                        WidgetRender.sparkline(context, quote.points, WidgetRender.trendColor(context, change), sparklineWidthDp, 40)
                            ?.let { setImageViewBitmap(R.id.row_sparkline, it) }
                        quote.asset.destination(size)?.let {
                            setOnClickPendingIntent(R.id.row_root, WidgetRender.open(context, it))
                        }
                    }
                    addView(R.id.rows, row)
                }
                setViewVisibility(R.id.stale_label, if (isCached) View.VISIBLE else View.GONE)
                setOnClickPendingIntent(
                    R.id.widget_root,
                    WidgetRender.open(context, WidgetLink.uri("market", widget = "market", size = size)),
                )
            }
        }
    }
}
