package com.ledger.widgets.quickactions

import com.ledger.widgets.R
import com.ledger.widgets.balance
import com.ledger.widgets.context
import com.ledger.widgets.core.WidgetStore
import com.ledger.widgets.inflate
import com.ledger.widgets.text
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner

@RunWith(RobolectricTestRunner::class)
class QuickActionsWidgetTest {
    private val store get() = WidgetStore(context)
    private fun render() = QuickActionsWidgetProvider().build(context).inflate()

    @Test
    fun asksToOpenTheWalletBeforeTheFirstSync() {
        assertEquals(context.getString(R.string.widget_quick_actions_setup_title), render().text(R.id.wallet_title))
    }

    @Test
    fun offersToAddAnAccountWhenThereIsNone() {
        store.saveBalance(balance(amount = 0.0, hasAccounts = false))
        val view = render()
        assertEquals(context.getString(R.string.widget_quick_actions_empty_title), view.text(R.id.wallet_title))
        assertEquals(
            context.getString(R.string.widget_quick_actions_add_account),
            view.findViewById<android.view.View>(R.id.wallet_action).contentDescription,
        )
    }

    @Test
    fun showsAZeroBalanceForAccountsWithoutFunds() {
        store.saveBalance(balance(amount = 0.0, changeRatio = null, hasAccounts = true))
        assertEquals("$0.00", render().text(R.id.wallet_title))
    }

    @Test
    fun showsTheBalanceWithTheUpdateTimeAndTrend() {
        store.saveBalance(balance())
        val view = render()
        assertEquals("$1,258.93", view.text(R.id.wallet_title))
        assertTrue(view.text(R.id.wallet_subtitle).startsWith("▲ 0.87%"))
    }
}
