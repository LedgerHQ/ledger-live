package com.ledger.widgets.market

import android.view.ViewGroup
import com.ledger.widgets.R
import com.ledger.widgets.context
import com.ledger.widgets.inflate
import com.ledger.widgets.isShown
import com.ledger.widgets.quote
import com.ledger.widgets.text
import com.ledger.widgets.usdSettings
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner

@RunWith(RobolectricTestRunner::class)
class MarketWidgetsTest {
    @Test
    fun marketAssetShowsTheAssetPriceAndTrend() {
        val view = MarketAssetWidgetProvider.views(context, quote(), usdSettings, isCached = false, size = "small")
            .inflate()
        assertEquals("Bitcoin", view.text(R.id.asset_name))
        assertEquals("$59,392.32", view.text(R.id.asset_price))
        assertTrue(view.isShown(R.id.trend_up))
        assertEquals("2.32%", view.text(R.id.trend_up_text))
        assertFalse(view.isShown(R.id.stale_label))
    }

    @Test
    fun marketAssetFlagsCachedData() {
        val view = MarketAssetWidgetProvider.views(
            context, quote(change24h = -1.5), usdSettings, isCached = true, size = "small",
        ).inflate()
        assertTrue(view.isShown(R.id.trend_down))
        assertTrue(view.isShown(R.id.stale_label))
    }

    @Test
    fun marketRankingsShowsOneRowPerAsset() {
        val quotes = listOf(
            quote(),
            quote(id = "ethereum", name = "Ethereum", ticker = "eth", price = 2_943.43, change24h = -1.2),
            quote(id = "solana", name = "Solana", ticker = "sol", price = 72.32, change24h = null),
        )
        val view = MarketRankingsWidgetProvider.views(
            context, quotes, usdSettings, isCached = false, size = "large", widthDp = 360,
        ).inflate()
        val rows = view.findViewById<ViewGroup>(R.id.rows)
        assertEquals(3, rows.childCount)
        assertEquals("Ethereum", rows.getChildAt(1).text(R.id.row_name))
        assertEquals("ETH", rows.getChildAt(1).text(R.id.row_ticker))
        assertEquals("$2,943.43", rows.getChildAt(1).text(R.id.row_price))
        assertTrue(rows.getChildAt(1).isShown(R.id.row_trend_down))
        assertEquals("—", rows.getChildAt(2).text(R.id.row_trend_flat))
    }

    @Test
    fun marketRankingsShowsSixRowsWhenLarge() {
        val quotes = (1..6).map { quote(id = "asset$it", name = "Asset $it", ticker = "a$it") }
        val view = MarketRankingsWidgetProvider.views(
            context, quotes, usdSettings, isCached = false, size = "xlarge", widthDp = 360,
        ).inflate()
        assertEquals(6, view.findViewById<ViewGroup>(R.id.rows).childCount)
    }
}
