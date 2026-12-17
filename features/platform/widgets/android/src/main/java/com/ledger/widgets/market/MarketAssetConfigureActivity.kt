package com.ledger.widgets.market

import android.app.Activity
import android.appwidget.AppWidgetManager
import android.content.Intent
import android.os.Bundle
import android.widget.ArrayAdapter
import android.widget.ListView
import androidx.appcompat.app.AppCompatActivity
import androidx.lifecycle.lifecycleScope
import com.ledger.widgets.R
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import com.ledger.widgets.core.WidgetStore

class MarketAssetConfigureActivity : AppCompatActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val appWidgetId = intent?.extras?.getInt(
            AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID,
        ) ?: AppWidgetManager.INVALID_APPWIDGET_ID
        if (appWidgetId == AppWidgetManager.INVALID_APPWIDGET_ID) {
            finish()
            return
        }
        setResult(Activity.RESULT_CANCELED, result(appWidgetId))
        title = getString(R.string.widget_market_pick_asset)

        val list = ListView(this)
        setContentView(list)
        val store = WidgetStore(this)
        val selected = store.selectedAsset(appWidgetId)
        val settings = store.marketSettings
        if (settings?.enabled != true) {
            val message = if (settings == null) R.string.widget_market_needs_wallet else R.string.widget_market_disabled
            list.adapter = ArrayAdapter(this, android.R.layout.simple_list_item_1, listOf(getString(message)))
            return
        }

        lifecycleScope.launch {
            val assets = withContext(Dispatchers.IO) {
                runCatching { MarketClient().assets("usd", PICKER_SIZE) }.getOrDefault(emptyList())
            }
            if (assets.isEmpty()) {
                list.adapter = ArrayAdapter(
                    this@MarketAssetConfigureActivity, android.R.layout.simple_list_item_1,
                    listOf(getString(R.string.widget_market_unavailable)),
                )
                return@launch
            }
            list.choiceMode = ListView.CHOICE_MODE_SINGLE
            list.adapter = ArrayAdapter(
                this@MarketAssetConfigureActivity, android.R.layout.simple_list_item_single_choice,
                assets.map { "${it.name} (${it.ticker.uppercase()})" },
            )
            assets.indexOfFirst { it.id == selected }.takeIf { it >= 0 }?.let { list.setItemChecked(it, true) }
            list.setOnItemClickListener { _, _, position, _ ->
                store.selectAsset(appWidgetId, assets[position].id)
                sendBroadcast(
                    Intent(this@MarketAssetConfigureActivity, MarketAssetWidgetProvider::class.java)
                        .setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE)
                        .putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, intArrayOf(appWidgetId)),
                )
                setResult(Activity.RESULT_OK, result(appWidgetId))
                finish()
            }
        }
    }

    private fun result(appWidgetId: Int) =
        Intent().putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, appWidgetId)

    private companion object {
        const val PICKER_SIZE = 50
    }
}
