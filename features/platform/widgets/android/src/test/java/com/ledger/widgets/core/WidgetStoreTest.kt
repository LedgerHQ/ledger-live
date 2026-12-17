package com.ledger.widgets.core

import com.ledger.widgets.balance
import com.ledger.widgets.context
import com.ledger.widgets.usdSettings
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner

@RunWith(RobolectricTestRunner::class)
class WidgetStoreTest {
    private val store get() = WidgetStore(context)

    @Test
    fun marketSettingsSurviveARoundTripAndOnlySaveWhenChanged() {
        val settings = usdSettings.copy(countervalueId = "usd")
        assertNull(store.marketSettings)
        assertTrue(store.saveMarketSettings(settings))
        assertFalse(store.saveMarketSettings(settings))
        assertEquals(settings, store.marketSettings)
    }

    @Test
    fun balanceSnapshotSurvivesARoundTrip() {
        assertTrue(store.saveBalance(balance()))
        assertFalse(store.saveBalance(balance()))
        assertEquals(balance(), store.balance)
    }

    @Test
    fun aFailedSyncWithAnUnchangedBalanceKeepsThePreviousTime() {
        store.saveBalance(balance())
        val later = balance().copy(updatedAt = balance().updatedAt + 60_000)

        assertFalse(store.saveBalance(later, confirmed = false))
        assertEquals(balance().updatedAt, store.balance?.updatedAt)

        assertTrue(store.saveBalance(later.copy(balance = 1_300.0), confirmed = false))
        assertEquals(later.updatedAt, store.balance?.updatedAt)
    }

    @Test
    fun theWidgetEyeOverridesHideBalanceUntilTheAppSettingChanges() {
        store.saveBalance(balance())
        store.toggleBalanceHidden()
        assertTrue(store.isBalanceHidden(store.balance!!))

        store.saveBalance(balance(discreet = true))
        assertTrue(store.isBalanceHidden(store.balance!!))
        store.saveBalance(balance(discreet = false))
        assertFalse(store.isBalanceHidden(store.balance!!))
    }

    @Test
    fun installsAreTrackedByWidgetIdSoAResizeIsNotAReinstall() {
        val small = InstalledWidget(7, "balance", "small")
        assertEquals(listOf(small) to emptyList<InstalledWidget>(), store.syncInstalled(listOf(small)))
        assertEquals(
            emptyList<InstalledWidget>() to emptyList<InstalledWidget>(),
            store.syncInstalled(listOf(small.copy(size = "large"))),
        )
        assertEquals(emptyList<InstalledWidget>() to listOf(small.copy(size = "large")), store.syncInstalled(emptyList()))
    }
}
