package com.ledger.widgets.balance

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.text.format.DateFormat
import android.text.format.DateUtils
import android.util.SizeF
import android.view.View
import android.widget.RemoteViews
import com.ledger.widgets.R
import java.util.Date
import com.ledger.widgets.core.WidgetLink
import com.ledger.widgets.core.WidgetRender
import com.ledger.widgets.core.WidgetStore
import com.ledger.widgets.quickactions.QuickActionsWidgetProvider

class BalanceWidgetProvider : AppWidgetProvider() {
    override fun onUpdate(context: Context, manager: AppWidgetManager, appWidgetIds: IntArray) {
        appWidgetIds.forEach { manager.updateAppWidget(it, views(context, manager, it)) }
    }

    override fun onAppWidgetOptionsChanged(
        context: Context,
        manager: AppWidgetManager,
        appWidgetId: Int,
        newOptions: Bundle,
    ) {
        manager.updateAppWidget(appWidgetId, views(context, manager, appWidgetId))
    }

    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action == ACTION_TOGGLE_HIDDEN) {
            WidgetStore(context).toggleBalanceHidden()
            updateAll(context)
            QuickActionsWidgetProvider.updateAll(context)
            return
        }
        super.onReceive(context, intent)
    }

    private fun views(context: Context, manager: AppWidgetManager, appWidgetId: Int): RemoteViews {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            return RemoteViews(
                mapOf(
                    SizeF(110f, 150f) to build(context, "small"),
                    SizeF(WidgetRender.LARGE_MIN_WIDTH_DP.toFloat(), 150f) to build(context, "large"),
                ),
            )
        }
        val width = manager.getAppWidgetOptions(appWidgetId).getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH)
        return build(context, WidgetRender.sizeName(width, 0, "balance"))
    }

    internal fun build(context: Context, size: String): RemoteViews {
        val store = WidgetStore(context)
        val open = WidgetLink.uri("portfolio", widget = "balance", size = size, extra = mapOf("action" to "open"))
        val snapshot = store.balance
            ?: return WidgetRender.message(context, R.string.widget_balance_title, R.string.widget_balance_needs_wallet, open)
        if (!snapshot.enabled) {
            return WidgetRender.message(context, R.string.widget_balance_title, R.string.widget_balance_disabled, open)
        }
        val hidden = store.isBalanceHidden(snapshot)
        val formatter = snapshot.formatter
        val layout = if (size == "large") R.layout.widget_balance_large else R.layout.widget_balance_small
        return RemoteViews(context.packageName, layout).apply {
            setOnClickPendingIntent(R.id.widget_root, WidgetRender.open(context, open))
            setTextViewText(R.id.balance_updated, updatedLabel(context, snapshot.updatedAt))
            val amount = if (hidden && !snapshot.isEmpty) formatter.masked else formatter.format(maxOf(0.0, snapshot.balance))
            setTextViewText(R.id.balance_amount, WidgetRender.amount(context, amount, formatter.decimalSeparator))
            setContentDescription(
                R.id.balance_amount,
                if (hidden && !snapshot.isEmpty) context.getString(R.string.widget_balance_hidden) else amount,
            )

            val showTrend = !snapshot.isEmpty && snapshot.changeRatio != null
            setViewVisibility(R.id.trend_row, if (showTrend) View.VISIBLE else View.GONE)
            if (showTrend) WidgetRender.trend(context, this, snapshot.changeRatio, formatter)

            setViewVisibility(R.id.balance_controls, if (snapshot.isEmpty) View.GONE else View.VISIBLE)
            setViewVisibility(R.id.balance_deposit, if (snapshot.isEmpty) View.VISIBLE else View.GONE)
            if (snapshot.isEmpty) {
                setOnClickPendingIntent(R.id.balance_deposit, WidgetRender.open(context, link(size, "deposit")))
            } else {
                setImageViewResource(R.id.balance_eye, if (hidden) R.drawable.widget_ic_eye_cross else R.drawable.widget_ic_eye)
                setInt(
                    R.id.balance_eye, "setBackgroundResource",
                    if (hidden) R.drawable.widget_control_selected else R.drawable.widget_control,
                )
                setContentDescription(
                    R.id.balance_eye,
                    context.getString(if (hidden) R.string.widget_balance_show else R.string.widget_balance_hide),
                )
                setOnClickPendingIntent(R.id.balance_eye, toggleIntent(context))
                setOnClickPendingIntent(R.id.balance_refresh, WidgetRender.open(context, link(size, "refresh")))
            }

            if (size == "large") {
                val color = if (snapshot.isEmpty) WidgetRender.color(context, R.color.widget_muted)
                else WidgetRender.trendColor(context, snapshot.changeRatio)
                WidgetRender.sparkline(context, snapshot.points, color, 173, 89)
                    ?.let { setImageViewBitmap(R.id.balance_chart, it) }
            }
        }
    }

    private fun link(size: String, action: String) = WidgetLink.uri(
        if (action == "deposit") "receive" else "portfolio",
        widget = "balance", size = size, extra = mapOf("action" to action),
    )

    private fun updatedLabel(context: Context, updatedAt: Long): String =
        if (DateUtils.isToday(updatedAt)) DateFormat.getTimeFormat(context).format(Date(updatedAt))
        else DateUtils.formatDateTime(context, updatedAt, DateUtils.FORMAT_SHOW_DATE or DateUtils.FORMAT_ABBREV_MONTH)

    private fun toggleIntent(context: Context): PendingIntent = PendingIntent.getBroadcast(
        context, 0,
        Intent(context, BalanceWidgetProvider::class.java).setAction(ACTION_TOGGLE_HIDDEN),
        PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
    )

    companion object {
        private const val ACTION_TOGGLE_HIDDEN = "com.ledger.widgets.TOGGLE_BALANCE_HIDDEN"

        fun updateAll(context: Context) {
            val manager = AppWidgetManager.getInstance(context)
            val ids = manager.getAppWidgetIds(ComponentName(context, BalanceWidgetProvider::class.java))
            if (ids.isNotEmpty()) BalanceWidgetProvider().onUpdate(context, manager, ids)
        }
    }
}
