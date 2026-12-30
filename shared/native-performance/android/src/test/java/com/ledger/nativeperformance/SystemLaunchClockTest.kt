package com.ledger.nativeperformance

import android.os.SystemClock
import com.google.common.truth.Truth.assertThat
import io.mockk.every
import io.mockk.mockkStatic
import io.mockk.unmockkStatic
import org.junit.Test

class SystemLaunchClockTest {
    @Test
    fun `reads the time since boot from the system clock`() {
        mockkStatic(SystemClock::class)
        every { SystemClock.elapsedRealtime() } returns 42

        try {
            assertThat(SystemLaunchClock.elapsedRealtime()).isEqualTo(42)
        } finally {
            unmockkStatic(SystemClock::class)
        }
    }

    @Test
    fun `reads the Unix time from the system`() {
        assertThat(SystemLaunchClock.currentTimeMillis()).isWithin(1_000).of(System.currentTimeMillis())
    }
}
