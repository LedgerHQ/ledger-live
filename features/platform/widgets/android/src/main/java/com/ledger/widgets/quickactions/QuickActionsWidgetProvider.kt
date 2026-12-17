package com.ledger.widgets.quickactions

import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.text.SpannableStringBuilder
import android.text.Spanned
import android.text.format.DateFormat
import android.text.format.DateUtils
import android.text.style.ForegroundColorSpan
import android.widget.RemoteViews
import com.ledger.widgets.R
import java.util.Date
import com.ledger.widgets.core.BalanceWidgetSnapshot
import com.ledger.widgets.core.WidgetLink
import com.ledger.widgets.core.WidgetRender
import com.ledger.widgets.core.WidgetStore

class QuickActionsWidgetProvider : AppWidgetProvider() {
    override fun onUpdate(context: Context, manager: AppWidgetManager, appWidgetIds: IntArray) {
        val views = build(context)
        appWidgetIds.forEach { manager.updateAppWidget(it, views) }
    }

    internal fun build(context: Context): RemoteViews {
        val store = WidgetStore(context)
        val snapshot = store.balance?.takeIf { it.enabled }
        return RemoteViews(context.packageName, R.layout.widget_quick_actions).apply {
            setOnClickPendingIntent(R.id.widget_root, WidgetRender.open(context, link("portfolio", "open")))
            setOnClickPendingIntent(R.id.wallet_transfer, WidgetRender.open(context, link("send", "transfer")))
            setOnClickPendingIntent(R.id.wallet_swap, WidgetRender.open(context, link("swap", "swap")))
            setOnClickPendingIntent(R.id.wallet_buy, WidgetRender.open(context, link("buy", "buy")))

            when {
                snapshot == null -> {
                    setTextViewText(R.id.wallet_title, context.getString(R.string.widget_quick_actions_setup_title))
                    setTextViewText(R.id.wallet_subtitle, context.getString(R.string.widget_quick_actions_setup_subtitle))
                    setOnClickPendingIntent(R.id.wallet_action, WidgetRender.open(context, link("portfolio", "open")))
                }
                snapshot.hasNoAccounts -> {
                    setTextViewText(R.id.wallet_title, context.getString(R.string.widget_quick_actions_empty_title))
                    setTextViewText(R.id.wallet_subtitle, context.getString(R.string.widget_quick_actions_empty_subtitle))
                    setContentDescription(R.id.wallet_action, context.getString(R.string.widget_quick_actions_add_account))
                    setOnClickPendingIntent(R.id.wallet_action, WidgetRender.open(context, link("add-account", "add_account")))
                }
                else -> {
                    val formatter = snapshot.formatter
                    val amount = if (store.isBalanceHidden(snapshot)) formatter.masked else formatter.format(snapshot.balance)
                    setTextViewText(R.id.wallet_title, WidgetRender.amount(context, amount, formatter.decimalSeparator))
                    setTextViewText(R.id.wallet_subtitle, subtitle(context, snapshot))
                    setContentDescription(R.id.wallet_action, context.getString(R.string.widget_quick_actions_receive))
                    setOnClickPendingIntent(R.id.wallet_action, WidgetRender.open(context, link("receive", "receive")))
                }
            }
        }
    }

    private fun subtitle(context: Context, snapshot: BalanceWidgetSnapshot): CharSequence {
        val updated = if (DateUtils.isToday(snapshot.updatedAt)) {
            DateFormat.getTimeFormat(context).format(Date(snapshot.updatedAt))
        } else {
            DateUtils.formatDateTime(context, snapshot.updatedAt, DateUtils.FORMAT_SHOW_DATE or DateUtils.FORMAT_ABBREV_MONTH)
        }
        val text = SpannableStringBuilder()
        snapshot.changeRatio?.let { change ->
            val arrow = if (change > 0) "▲ " else if (change < 0) "▼ " else ""
            text.append(arrow + snapshot.formatter.percentMagnitude(change), ForegroundColorSpan(WidgetRender.trendColor(context, change)), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
            text.append(" ")
        }
        return text.append(context.getString(R.string.widget_quick_actions_updated, updated))
    }

    private fun link(host: String, action: String) =
        WidgetLink.uri(host, widget = "wallet", size = "large", extra = mapOf("action" to action))

    companion object {
        fun updateAll(context: Context) {
            val manager = AppWidgetManager.getInstance(context)
            val ids = manager.getAppWidgetIds(ComponentName(context, QuickActionsWidgetProvider::class.java))
            if (ids.isNotEmpty()) QuickActionsWidgetProvider().onUpdate(context, manager, ids)
        }
    }
}
