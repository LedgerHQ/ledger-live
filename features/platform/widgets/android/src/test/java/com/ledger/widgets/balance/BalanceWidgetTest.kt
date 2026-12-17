package com.ledger.widgets.balance

import com.ledger.widgets.R
import com.ledger.widgets.balance
import com.ledger.widgets.context
import com.ledger.widgets.core.WidgetStore
import com.ledger.widgets.inflate
import com.ledger.widgets.isShown
import com.ledger.widgets.text
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner

@RunWith(RobolectricTestRunner::class)
class BalanceWidgetTest {
    private val store get() = WidgetStore(context)
    private fun render(size: String) = BalanceWidgetProvider().build(context, size).inflate()

    @Test
    fun asksToOpenTheWalletBeforeTheFirstSync() {
        val view = render("small")
        assertEquals(context.getString(R.string.widget_balance_needs_wallet), view.text(R.id.message_text))
    }

    @Test
    fun showsANeutralMessageWhenTheFlagIsOff() {
        store.saveBalance(balance(enabled = false))
        val view = render("small")
        assertEquals(context.getString(R.string.widget_balance_disabled), view.text(R.id.message_text))
    }

    @Test
    fun showsTheBalanceWithItsTrendAndControls() {
        store.saveBalance(balance())
        for (size in listOf("small", "large")) {
            val view = render(size)
            assertEquals("$1,258.93", view.text(R.id.balance_amount))
            assertTrue(view.isShown(R.id.trend_up))
            assertEquals("0.87%", view.text(R.id.trend_up_text))
            assertTrue(view.isShown(R.id.balance_controls))
            assertFalse(view.isShown(R.id.balance_deposit))
        }
    }

    @Test
    fun masksTheAmountWhenHideBalanceIsOn() {
        store.saveBalance(balance(discreet = true))
        assertEquals("$ ••••", render("small").text(R.id.balance_amount))

        store.toggleBalanceHidden()
        assertEquals("$1,258.93", render("small").text(R.id.balance_amount))
    }

    @Test
    fun offersDepositForAnEmptyWallet() {
        store.saveBalance(balance(amount = 0.0, changeRatio = null))
        val view = render("large")
        assertEquals("$0.00", view.text(R.id.balance_amount))
        assertTrue(view.isShown(R.id.balance_deposit))
        assertFalse(view.isShown(R.id.balance_controls))
        assertFalse(view.isShown(R.id.trend_row))
    }
}
